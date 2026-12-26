import random
from datetime import date, datetime, timedelta
from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import get_db
from app.deps import current_plan, get_user
from app.models import (
    ActivityLog,
    Banner,
    Certificate,
    Exercise,
    Favorite,
    Language,
    Lesson,
    Level,
    ListeningItem,
    Module,
    Payment,
    Question,
    ReadingItem,
    SrsCard,
    Subscription,
    Test,
    TestAttempt,
    User,
    UserLanguage,
    UserProgress,
    VocabularyWord,
    WritingPrompt,
    WritingSubmission,
)
from app.security import read_invoice_payload
from app.services import ai as ai_service
from app.services.access import FEATURES, FREE_LESSONS, FREE_VOCAB, PRICES
from app.services.activity import touch
from app.services.billing import activate, create_stars_invoice, price_for
from app.services.certs import render_pdf, verify_url
from app.services.grading import is_correct, score_percent, speech_overlap, structure_score
from app.services.srs import review as sm2
from app.services.text import pick, ui_lang

router = APIRouter(tags=["learn"])
LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]


class LangsIn(BaseModel):
    interface_lang: str | None = None
    theme: str | None = None
    languages: list[str] | None = None


class AnswerIn(BaseModel):
    id: int
    answer: str


class AnswersIn(BaseModel):
    answers: list[AnswerIn]


class CheckIn(BaseModel):
    answer: str


class BankIn(BaseModel):
    answers: list[str] = Field(default_factory=list)


class ReviewIn(BaseModel):
    quality: int


class WritingIn(BaseModel):
    text: str


class SpeechIn(BaseModel):
    language: str
    expected: str
    transcript: str


class ChatIn(BaseModel):
    language: str
    level: str = "A1"
    messages: list[dict]


class InvoiceIn(BaseModel):
    plan: str
    period: str


class StarsIn(BaseModel):
    telegram_payment_charge_id: str
    invoice_payload: str
    total_amount: int
    currency: str


class CertIn(BaseModel):
    language: str
    level: str


def _lang(db: Session, code: str) -> Language:
    row = db.query(Language).filter_by(code=code, active=True).one_or_none()
    if row is None:
        raise HTTPException(404, "language")
    return row


def _ui(user: User) -> str:
    return ui_lang(user.interface_lang)


def _plan(db: Session, user: User) -> str:
    if user.role == "admin":
        return "premium"
    return current_plan(db, user)


def _ordered_lessons(db: Session, language_id: int) -> list[Lesson]:
    return (
        db.query(Lesson)
        .join(Module, Lesson.module_id == Module.id)
        .join(Level, Module.level_id == Level.id)
        .filter(Level.language_id == language_id)
        .order_by(Level.sort_order, Module.sort_order, Lesson.sort_order, Lesson.id)
        .all()
    )


def _lesson_index(db: Session, lesson: Lesson) -> int:
    level = lesson.module.level
    rows = _ordered_lessons(db, level.language_id)
    return next(index for index, row in enumerate(rows) if row.id == lesson.id)


def _locked(db: Session, user: User, lesson: Lesson) -> bool:
    if _plan(db, user) != "free":
        return False
    return _lesson_index(db, lesson) >= FREE_LESSONS


def _load_lesson(db: Session, lesson_id: int) -> Lesson:
    lesson = (
        db.query(Lesson)
        .options(joinedload(Lesson.module).joinedload(Module.level).joinedload(Level.language), joinedload(Lesson.exercises))
        .filter(Lesson.id == lesson_id)
        .one_or_none()
    )
    if lesson is None:
        raise HTTPException(404, "lesson")
    return lesson


def _word_out(word: VocabularyWord, favorite: bool, card: SrsCard | None) -> dict:
    learned = bool(card and card.repetitions >= 2 and card.last_quality >= 3)
    return {
        "id": word.id,
        "word": word.word,
        "translation_tg": word.translation_tg,
        "translation_ru": word.translation_ru,
        "ipa": word.ipa,
        "example": word.example,
        "example_tg": word.example_tg,
        "category": word.category,
        "cefr": word.cefr,
        "audio_url": word.audio_url,
        "favorite": favorite,
        "learned": learned,
        "due": card.due_on.isoformat() if card else None,
    }


def _exercise_out(exercise: Exercise, lang: str, reveal: bool = False) -> dict:
    data = {
        "id": exercise.id,
        "phase": exercise.phase,
        "type": exercise.type,
        "prompt": exercise.prompt,
        "hint": pick(exercise, "hint", lang),
        "options": exercise.options,
        "topic": exercise.topic,
    }
    if reveal:
        data["answer"] = exercise.answer
        data["explanation"] = pick(exercise, "explanation", lang)
    return data


def _subscription_out(db: Session, user: User) -> dict:
    subscription = db.query(Subscription).filter_by(user_id=user.id).one_or_none()
    code = _plan(db, user)
    return {
        "code": code,
        "period": None if code == "free" or subscription is None else subscription.period,
        "expires_at": None if subscription is None or subscription.expires_at is None else subscription.expires_at.isoformat(),
        "features": FEATURES[code],
    }


def _advance(db: Session, user: User, lesson: Lesson) -> None:
    level = lesson.module.level
    lesson_ids = [row.id for row in _ordered_lessons(db, level.language_id) if row.module.level_id == level.id]
    done = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == user.id, UserProgress.lesson_id.in_(lesson_ids), UserProgress.status == "completed")
        .count()
    )
    if done < len(lesson_ids) or not lesson_ids:
        return
    link = db.query(UserLanguage).filter_by(user_id=user.id, language_id=level.language_id).one_or_none()
    if link is None:
        link = UserLanguage(user_id=user.id, language_id=level.language_id, selected=True)
        db.add(link)
    if link.current_level == level.code and level.code in LEVELS and level.code != "C2":
        link.current_level = LEVELS[LEVELS.index(level.code) + 1]


def _test_open(plan: str, test: Test) -> bool:
    if plan != "free":
        return True
    if test.is_exam:
        return False
    if test.kind in {"placement", "grammar", "vocabulary"}:
        return True
    return test.kind == "level_final" and test.level == "A1"


def _estimate(test: Test, percent: int) -> str | None:
    if not test.is_exam:
        return None
    if test.exam_family == "ielts":
        value = min(8.0, max(4.0, round((4 + percent / 25) * 2) / 2))
        return f"IELTS estimate {value:.1f} (short practice)"
    if test.exam_family == "toefl":
        return f"TOEFL estimate {round(40 + percent * 0.8)} (short practice)"
    labels = {"torfl": "TORFL", "hsk": "HSK", "goethe": "Goethe", "cefr": "CEFR"}
    if test.exam_family in labels:
        return f"{labels[test.exam_family]} practice {percent}%"
    return None


def _placement_level(correct: int, total: int) -> str:
    if total <= 0:
        return "A1"
    ratio = correct / total
    if ratio < 0.34:
        return "A1"
    if ratio < 0.5:
        return "A2"
    if ratio < 0.67:
        return "B1"
    if ratio < 0.84:
        return "B2"
    return "C1"


@router.get("/me")
def me(user: User = Depends(get_user), db: Session = Depends(get_db)):
    return {"user": _user_out(user), "plan": _subscription_out(db, user)}


@router.patch("/me")
def update_me(body: LangsIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    if body.interface_lang in {"tg", "ru", "fa"}:
        user.interface_lang = body.interface_lang
    if body.theme in {"light", "dark", "system"}:
        user.theme = body.theme
    if body.languages is not None:
        codes = set(body.languages)
        rows = db.query(Language).filter(Language.active.is_(True)).all()
        existing = {row.language_id: row for row in db.query(UserLanguage).filter_by(user_id=user.id)}
        for language in rows:
            link = existing.get(language.id)
            chosen = language.code in codes
            if link is None and chosen:
                db.add(UserLanguage(user_id=user.id, language_id=language.id, selected=True))
            elif link is not None:
                link.selected = chosen
    db.commit()
    return me(user, db)


@router.delete("/me")
def delete_me(user: User = Depends(get_user), db: Session = Depends(get_db)):
    db.delete(user)
    db.commit()
    return {"deleted": True}


@router.get("/me/export")
def export_me(user: User = Depends(get_user), db: Session = Depends(get_db)):
    progress = db.query(UserProgress).filter_by(user_id=user.id).all()
    attempts = db.query(TestAttempt).filter_by(user_id=user.id).all()
    return {
        "user": _user_out(user),
        "progress": [{"lesson_id": row.lesson_id, "status": row.status, "score": row.score} for row in progress],
        "tests": [{"test_id": row.test_id, "score": row.score} for row in attempts if row.submitted_at],
    }


def _user_out(user: User) -> dict:
    return {
        "id": user.id,
        "telegram_id": user.telegram_id,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "photo_url": user.photo_url,
        "interface_lang": user.interface_lang,
        "theme": user.theme,
        "role": user.role,
        "streak": user.streak,
        "xp": user.xp,
    }


@router.get("/dashboard")
def dashboard(user: User = Depends(get_user), db: Session = Depends(get_db)):
    lang = _ui(user)
    selected = (
        db.query(UserLanguage, Language)
        .join(Language, UserLanguage.language_id == Language.id)
        .filter(UserLanguage.user_id == user.id, UserLanguage.selected.is_(True))
        .all()
    )
    cards = []
    total_lessons = 0
    done_lessons = 0
    continue_lesson = None
    for link, language in selected:
        lessons = _ordered_lessons(db, language.id)
        total_lessons += len(lessons)
        progress_rows = {
            row.lesson_id: row
            for row in db.query(UserProgress).filter(UserProgress.user_id == user.id, UserProgress.lesson_id.in_([item.id for item in lessons] or [0]))
        }
        finished = [item for item in lessons if progress_rows.get(item.id) and progress_rows[item.id].status == "completed"]
        done_lessons += len(finished)
        percent = score_percent(len(finished), len(lessons))
        cards.append(
            {
                "code": language.code,
                "name": pick(language, "name", lang),
                "flag": language.flag,
                "level": link.current_level,
                "progress_percent": percent,
            }
        )
        if continue_lesson is None:
            for item in lessons:
                row = progress_rows.get(item.id)
                if row is None or row.status != "completed":
                    continue_lesson = item
                    break
    last = (
        db.query(UserProgress)
        .filter_by(user_id=user.id)
        .order_by(UserProgress.updated_at.desc())
        .first()
    )
    last_lesson = None
    if last:
        lesson = _load_lesson(db, last.lesson_id)
        last_lesson = _lesson_brief(lesson, lang, last)
    words = _visible_words(db, user)
    word = None
    if words:
        word = _word_out(words[date.today().toordinal() % len(words)], False, None)
    week = []
    logs = {row.day: row for row in db.query(ActivityLog).filter_by(user_id=user.id)}
    for offset in range(6, -1, -1):
        day = date.today() - timedelta(days=offset)
        row = logs.get(day)
        week.append({"date": day.isoformat(), "xp": 0 if row is None else row.xp, "lessons": 0 if row is None else row.lessons})
    today = logs.get(date.today())
    lessons_today = 0 if today is None else today.lessons
    reviews_today = 0 if today is None else today.reviews
    attempts = db.query(TestAttempt).filter(TestAttempt.user_id == user.id, TestAttempt.score.isnot(None)).all()
    learned = 0
    for card in db.query(SrsCard).filter_by(user_id=user.id):
        if card.repetitions >= 2 and card.last_quality >= 3:
            learned += 1
    minutes = sum(row.minutes for row in logs.values())
    banners = db.query(Banner).filter_by(active=True).order_by(Banner.sort_order).all()
    return {
        "user": _user_out(user),
        "plan": _subscription_out(db, user),
        "needs_languages": not cards,
        "progress_percent": score_percent(done_lessons, total_lessons),
        "languages": cards,
        "continue_lesson": None if continue_lesson is None else _lesson_brief(continue_lesson, lang, None),
        "last_lesson": last_lesson,
        "daily_task": {
            "lessons": lessons_today,
            "reviews": reviews_today,
            "lesson_goal": 1,
            "review_goal": 10,
            "completed": lessons_today >= 1 or reviews_today >= 10,
        },
        "word_of_day": word,
        "stats": {
            "lessons_done": done_lessons,
            "lessons_total": total_lessons,
            "words_learned": learned,
            "words_total": len(words),
            "tests_taken": len(attempts),
            "avg_score": 0 if not attempts else round(sum(row.score or 0 for row in attempts) / len(attempts)),
            "minutes": minutes,
        },
        "week": week,
        "banners": [{"id": row.id, "title": pick(row, "title", lang), "link": row.link} for row in banners],
    }


def _lesson_brief(lesson: Lesson, lang: str, progress: UserProgress | None) -> dict:
    level = lesson.module.level
    return {
        "id": lesson.id,
        "title": lesson.title,
        "title_tg": pick(lesson, "title", lang),
        "language": level.language.code,
        "level": level.code,
        "status": "new" if progress is None else progress.status,
        "score": None if progress is None else progress.score,
        "duration_min": lesson.duration_min,
        "kind": lesson.kind,
    }


def _visible_words(db: Session, user: User) -> list[VocabularyWord]:
    selected = [row.language_id for row in db.query(UserLanguage).filter_by(user_id=user.id, selected=True)]
    query = db.query(VocabularyWord)
    if selected:
        query = query.filter(VocabularyWord.language_id.in_(selected))
    rows = query.all()
    rows.sort(key=lambda item: (LEVELS.index(item.cefr) if item.cefr in LEVELS else 9, item.id))
    if _plan(db, user) == "free":
        return rows[:FREE_VOCAB]
    return rows


@router.get("/languages")
def languages(user: User = Depends(get_user), db: Session = Depends(get_db)):
    lang = _ui(user)
    chosen = {row.language_id: row for row in db.query(UserLanguage).filter_by(user_id=user.id)}
    rows = []
    for language in db.query(Language).filter_by(active=True).order_by(Language.sort_order):
        link = chosen.get(language.id)
        lessons = _ordered_lessons(db, language.id)
        done = (
            db.query(UserProgress)
            .filter(
                UserProgress.user_id == user.id,
                UserProgress.status == "completed",
                UserProgress.lesson_id.in_([item.id for item in lessons] or [0]),
            )
            .count()
        )
        rows.append(
            {
                "code": language.code,
                "name": pick(language, "name", lang),
                "flag": language.flag,
                "selected": bool(link and link.selected),
                "level": "A1" if link is None else link.current_level,
                "lessons": len(lessons),
                "completed": done,
            }
        )
    return rows


@router.get("/academy/{code}")
def academy(code: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    language = _lang(db, code)
    lang = _ui(user)
    plan = _plan(db, user)
    lessons = _ordered_lessons(db, language.id)
    progress = {row.lesson_id: row for row in db.query(UserProgress).filter_by(user_id=user.id)}
    index = {row.id: position for position, row in enumerate(lessons)}
    levels = []
    for level in sorted(language.levels, key=lambda item: item.sort_order):
        modules = []
        level_lessons = []
        for module in sorted(level.modules, key=lambda item: item.sort_order):
            items = []
            for lesson in sorted(module.lessons, key=lambda item: (item.sort_order, item.id)):
                row = progress.get(lesson.id)
                locked = plan == "free" and index[lesson.id] >= FREE_LESSONS
                payload = {
                    "id": lesson.id,
                    "title": lesson.title,
                    "title_local": pick(lesson, "title", lang),
                    "duration_min": lesson.duration_min,
                    "kind": lesson.kind,
                    "status": "new" if row is None else row.status,
                    "score": None if row is None else row.score,
                    "locked": locked,
                }
                items.append(payload)
                level_lessons.append(payload)
            modules.append({"id": module.id, "title": pick(module, "title", lang), "skill": module.skill, "lessons": items})
        finished = sum(1 for item in level_lessons if item["status"] == "completed")
        levels.append(
            {
                "code": level.code,
                "title": pick(level, "title", lang),
                "description": pick(level, "description", lang),
                "progress_percent": score_percent(finished, len(level_lessons)),
                "modules": modules,
            }
        )
    return {"language": {"code": language.code, "name": pick(language, "name", lang), "flag": language.flag}, "levels": levels}


@router.get("/lessons/{lesson_id}")
def lesson_detail(lesson_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    lesson = _load_lesson(db, lesson_id)
    if _locked(db, user, lesson):
        raise HTTPException(402, "pro")
    lang = _ui(user)
    level = lesson.module.level
    progress = db.query(UserProgress).filter_by(user_id=user.id, lesson_id=lesson.id).one_or_none()
    if progress is None:
        progress = UserProgress(user_id=user.id, lesson_id=lesson.id, status="started")
        db.add(progress)
        db.commit()
    words = (
        db.query(VocabularyWord)
        .filter_by(language_id=level.language_id, cefr=level.code)
        .order_by(VocabularyWord.id)
        .limit(6)
        .all()
    )
    exercises = sorted(lesson.exercises, key=lambda item: item.sort_order)
    return {
        "id": lesson.id,
        "title": lesson.title,
        "title_local": pick(lesson, "title", lang),
        "language": level.language.code,
        "level": level.code,
        "objective": pick(lesson, "objective", lang),
        "grammar_rule": lesson.grammar_rule,
        "explanation": pick(lesson, "explanation", lang),
        "examples": lesson.examples,
        "pronunciation": lesson.pronunciation,
        "duration_min": lesson.duration_min,
        "kind": lesson.kind,
        "status": progress.status,
        "score": progress.score,
        "vocabulary": [_word_out(word, False, None) for word in words],
        "practice": [_exercise_out(item, lang) for item in exercises if item.phase != "test"],
        "test": [_exercise_out(item, lang) for item in exercises if item.phase == "test"],
    }


@router.post("/exercises/{exercise_id}/check")
def check_exercise(exercise_id: int, body: CheckIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(404, "exercise")
    lesson = _load_lesson(db, exercise.lesson_id)
    if _locked(db, user, lesson):
        raise HTTPException(402, "pro")
    if exercise.phase == "test":
        raise HTTPException(400, "submit the lesson test")
    ok = is_correct(exercise.answer, body.answer, exercise.type)
    lang = _ui(user)
    touch(db, user, minutes=1, xp=2 if ok else 0)
    db.commit()
    return {"correct": ok, "explanation": pick(exercise, "explanation", lang), "expected": exercise.answer}


@router.post("/lessons/{lesson_id}/test")
def submit_lesson(lesson_id: int, body: AnswersIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    lesson = _load_lesson(db, lesson_id)
    if _locked(db, user, lesson):
        raise HTTPException(402, "pro")
    lang = _ui(user)
    exam = [item for item in lesson.exercises if item.phase == "test"] or list(lesson.exercises)
    given = {item.id: item.answer for item in body.answers}
    correct = 0
    details = []
    for exercise in sorted(exam, key=lambda item: item.sort_order):
        ok = is_correct(exercise.answer, given.get(exercise.id, ""), exercise.type)
        correct += int(ok)
        details.append(
            {
                "id": exercise.id,
                "correct": ok,
                "expected": exercise.answer,
                "explanation": pick(exercise, "explanation", lang),
            }
        )
    percent = score_percent(correct, len(exam))
    passed = percent >= 60
    progress = db.query(UserProgress).filter_by(user_id=user.id, lesson_id=lesson.id).one_or_none()
    if progress is None:
        progress = UserProgress(user_id=user.id, lesson_id=lesson.id)
        db.add(progress)
    first_completion = progress.status != "completed"
    if passed:
        progress.status = "completed"
        progress.score = max(progress.score or 0, percent)
        progress.completed_at = progress.completed_at or datetime.utcnow()
        touch(db, user, minutes=lesson.duration_min, xp=20 + percent // 5, lessons=1 if first_completion else 0)
        db.flush()
        _advance(db, user, lesson)
    else:
        progress.status = "started"
        progress.score = max(progress.score or 0, percent)
        touch(db, user, minutes=3, xp=5)
    progress.updated_at = datetime.utcnow()
    db.commit()
    upcoming = _ordered_lessons(db, lesson.module.level.language_id)
    position = next(index for index, item in enumerate(upcoming) if item.id == lesson.id)
    nxt = upcoming[position + 1].id if position + 1 < len(upcoming) else None
    return {"score": percent, "correct": correct, "total": len(exam), "passed": passed, "xp": user.xp, "next_lesson_id": nxt, "details": details}


@router.get("/vocabulary")
def vocabulary(
    lang: str | None = None,
    q: str | None = None,
    cefr: str | None = None,
    tab: str = "all",
    user: User = Depends(get_user),
    db: Session = Depends(get_db),
):
    rows = _visible_words(db, user)
    if lang:
        language = _lang(db, lang)
        rows = [row for row in rows if row.language_id == language.id]
    if cefr:
        rows = [row for row in rows if row.cefr == cefr]
    if q:
        needle = q.casefold()
        rows = [row for row in rows if needle in row.word.casefold() or needle in row.translation_tg.casefold() or needle in row.translation_ru.casefold()]
    favorites = {row.word_id for row in db.query(Favorite).filter_by(user_id=user.id)}
    cards = {row.word_id: row for row in db.query(SrsCard).filter_by(user_id=user.id)}
    today = date.today()
    if tab == "favorite":
        rows = [row for row in rows if row.id in favorites]
    elif tab == "learned":
        rows = [row for row in rows if cards.get(row.id) and cards[row.id].repetitions >= 2 and cards[row.id].last_quality >= 3]
    elif tab == "new":
        rows = [row for row in rows if row.id not in cards or cards[row.id].repetitions == 0]
    elif tab == "due":
        rows = [row for row in rows if cards.get(row.id) and cards[row.id].due_on <= today]
    return [_word_out(row, row.id in favorites, cards.get(row.id)) for row in rows]


@router.get("/vocabulary/daily")
def daily_words(user: User = Depends(get_user), db: Session = Depends(get_db)):
    rows = _visible_words(db, user)
    cards = {row.word_id: row for row in db.query(SrsCard).filter_by(user_id=user.id)}
    today = date.today()
    due = [row for row in rows if cards.get(row.id) and cards[row.id].due_on <= today]
    fresh = [row for row in rows if row.id not in cards]
    picked = (due + fresh)[:5]
    favorites = {row.word_id for row in db.query(Favorite).filter_by(user_id=user.id)}
    return [_word_out(row, row.id in favorites, cards.get(row.id)) for row in picked]


@router.get("/vocabulary/lookup")
def lookup(lang: str, word: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    language = _lang(db, lang)
    needle = word.strip().casefold()
    rows = db.query(VocabularyWord).filter_by(language_id=language.id).all()
    found = next((row for row in rows if row.word.casefold() == needle or needle in row.word.casefold()), None)
    if found is None:
        raise HTTPException(404, "word")
    visible = {row.id for row in _visible_words(db, user)}
    if found.id not in visible and _plan(db, user) == "free":
        raise HTTPException(402, "pro")
    favorite = db.query(Favorite).filter_by(user_id=user.id, word_id=found.id).first() is not None
    card = db.query(SrsCard).filter_by(user_id=user.id, word_id=found.id).one_or_none()
    return _word_out(found, favorite, card)


@router.post("/vocabulary/{word_id}/favorite")
def toggle_favorite(word_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    word = db.get(VocabularyWord, word_id)
    if word is None:
        raise HTTPException(404, "word")
    row = db.query(Favorite).filter_by(user_id=user.id, word_id=word_id).one_or_none()
    if row:
        db.delete(row)
        state = False
    else:
        db.add(Favorite(user_id=user.id, word_id=word_id))
        state = True
    db.commit()
    return {"favorite": state}


@router.post("/vocabulary/{word_id}/review")
def review_word(word_id: int, body: ReviewIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    word = db.get(VocabularyWord, word_id)
    if word is None or word.id not in {item.id for item in _visible_words(db, user)}:
        raise HTTPException(404, "word")
    card = db.query(SrsCard).filter_by(user_id=user.id, word_id=word_id).one_or_none()
    if card is None:
        card = SrsCard(user_id=user.id, word_id=word_id, due_on=date.today())
        db.add(card)
        db.flush()
    result = sm2(card.ease, card.interval_days, card.repetitions, body.quality)
    card.ease = result["ease"]
    card.interval_days = result["interval_days"]
    card.repetitions = result["repetitions"]
    card.due_on = result["due_on"]
    card.last_quality = body.quality
    if result["lapsed"]:
        card.lapses += 1
    touch(db, user, reviews=1, xp=3 if body.quality >= 3 else 1)
    db.commit()
    return {"due_on": card.due_on.isoformat(), "interval_days": card.interval_days, "repetitions": card.repetitions}


@router.get("/listening")
def listening(lang: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    language = _lang(db, lang)
    ui = _ui(user)
    rows = []
    for item in db.query(ListeningItem).filter_by(language_id=language.id).order_by(ListeningItem.id):
        rows.append(
            {
                "id": item.id,
                "level": item.level,
                "title": item.title,
                "title_local": item.title_tg if ui == "tg" else item.title,
                "audio_url": item.audio_url,
                "questions": [_public_bank(question, index) for index, question in enumerate(item.questions or [])],
            }
        )
    return rows


@router.get("/listening/{item_id}")
def listening_one(item_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    item = db.get(ListeningItem, item_id)
    if item is None:
        raise HTTPException(404, "listening")
    return {
        "id": item.id,
        "level": item.level,
        "title": item.title,
        "transcript": item.transcript,
        "audio_url": item.audio_url,
        "questions": [_public_bank(question, index) for index, question in enumerate(item.questions or [])],
    }


@router.post("/listening/{item_id}/check")
def listening_check(item_id: int, body: BankIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    item = db.get(ListeningItem, item_id)
    if item is None:
        raise HTTPException(404, "listening")
    return _grade_bank(db, user, item.questions or [], body.answers, _ui(user), 8)


@router.get("/reading")
def reading(lang: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    language = _lang(db, lang)
    return [
        {
            "id": item.id,
            "level": item.level,
            "title": item.title,
            "text": item.text,
            "questions": [_public_bank(question, index) for index, question in enumerate(item.questions or [])],
        }
        for item in db.query(ReadingItem).filter_by(language_id=language.id)
    ]


@router.post("/reading/{item_id}/check")
def reading_check(item_id: int, body: BankIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    item = db.get(ReadingItem, item_id)
    if item is None:
        raise HTTPException(404, "reading")
    return _grade_bank(db, user, item.questions or [], body.answers, _ui(user), 8)


def _public_bank(question: dict, index: int) -> dict:
    return {"id": index, "type": question.get("type") or "mcq", "prompt": question.get("prompt"), "options": question.get("options")}


def _grade_bank(db: Session, user: User, questions: list, answers: list[str], lang: str, minutes: int) -> dict:
    correct = 0
    details = []
    for index, question in enumerate(questions):
        given = answers[index] if index < len(answers) else ""
        ok = is_correct(str(question.get("answer")), given, question.get("type") or "mcq")
        correct += int(ok)
        explanation = question.get(f"explanation_{lang}") or question.get("explanation_tg") or ""
        details.append({"id": index, "correct": ok, "expected": question.get("answer"), "explanation": explanation})
    percent = score_percent(correct, len(questions))
    touch(db, user, minutes=minutes, xp=10 if percent >= 60 else 4)
    db.commit()
    return {"score": percent, "correct": correct, "total": len(questions), "details": details}


def _need(db: Session, user: User, minimum: str) -> None:
    plan = _plan(db, user)
    order = {"free": 0, "pro": 1, "premium": 2}
    if order[plan] < order[minimum]:
        raise HTTPException(402, minimum)


@router.get("/writing")
def writing(lang: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    language = _lang(db, lang)
    ui = _ui(user)
    plan = _plan(db, user)
    rows = []
    for item in db.query(WritingPrompt).filter_by(language_id=language.id):
        locked = plan == "free" and item.level != "A1"
        rows.append(
            {
                "id": item.id,
                "level": item.level,
                "kind": item.kind,
                "prompt": pick(item, "prompt", ui),
                "prompt_target": item.prompt_target,
                "min_words": item.min_words,
                "locked": locked,
            }
        )
    return rows


@router.post("/writing/{prompt_id}")
def write_answer(prompt_id: int, body: WritingIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    prompt = db.get(WritingPrompt, prompt_id)
    if prompt is None:
        raise HTTPException(404, "prompt")
    plan = _plan(db, user)
    if plan == "free" and prompt.level != "A1":
        raise HTTPException(402, "pro")
    language = db.get(Language, prompt.language_id)
    graded = structure_score(body.text, prompt.min_words, prompt.keywords or [])
    feedback = None
    ai_error = None
    if plan == "premium":
        try:
            feedback = ai_service.complete(
                db,
                user,
                "writing",
                language.code,
                prompt.level,
                _ui(user),
                [{"role": "user", "content": f"Prompt: {prompt.prompt_target}\nStudent text:\n{body.text}\nCorrect the text and explain the main mistakes."}],
            )
        except HTTPException as exc:
            ai_error = exc.detail
    db.add(WritingSubmission(user_id=user.id, prompt_id=prompt.id, text=body.text, structure_score=graded["score"], ai_feedback=feedback))
    touch(db, user, minutes=8, xp=8)
    db.commit()
    graded["ai_feedback"] = feedback
    graded["ai_error"] = ai_error
    graded["note"] = "structure"
    return graded


@router.get("/speaking")
def speaking(lang: str, user: User = Depends(get_user), db: Session = Depends(get_db)):
    language = _lang(db, lang)
    rows = db.query(VocabularyWord).filter_by(language_id=language.id).order_by(VocabularyWord.id).limit(12).all()
    return [
        {"id": row.id, "expected": row.example or row.word, "word": row.word, "ipa": row.ipa, "cefr": row.cefr, "translation_tg": row.translation_tg}
        for row in rows
        if row.example or row.word
    ]


@router.post("/speaking/score")
def speaking_score(body: SpeechIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "pro")
    score = speech_overlap(body.expected, body.transcript, body.language)
    touch(db, user, minutes=2, xp=4 if score >= 70 else 1)
    db.commit()
    return {"score": score}


@router.post("/speaking/feedback")
def speaking_feedback(body: SpeechIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "premium")
    score = speech_overlap(body.expected, body.transcript, body.language)
    text = ai_service.complete(
        db,
        user,
        "speaking",
        body.language,
        "B1",
        _ui(user),
        [{"role": "user", "content": f"Expected phrase: {body.expected}\nHeard transcript: {body.transcript}\nOverlap score: {score}. Comment on pronunciation gaps. Do not invent sounds you cannot hear; use only the transcript."}],
    )
    db.commit()
    return {"score": score, "feedback": text}


@router.get("/tests")
def tests(lang: str | None = None, user: User = Depends(get_user), db: Session = Depends(get_db)):
    ui = _ui(user)
    plan = _plan(db, user)
    query = db.query(Test)
    if lang:
        query = query.filter(Test.language_id == _lang(db, lang).id)
    rows = []
    for test in query.order_by(Test.id):
        rows.append(
            {
                "id": test.id,
                "kind": test.kind,
                "level": test.level,
                "title": pick(test, "title", ui),
                "duration_sec": test.duration_sec,
                "is_exam": test.is_exam,
                "exam_family": test.exam_family,
                "disclaimer": pick(test, "disclaimer", ui),
                "locked": not _test_open(plan, test),
                "language": None if test.language_id is None else db.get(Language, test.language_id).code,
            }
        )
    return rows


@router.post("/tests/{test_id}/start")
def start_test(test_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    test = db.get(Test, test_id)
    if test is None:
        raise HTTPException(404, "test")
    if not _test_open(_plan(db, user), test):
        raise HTTPException(402, "pro")
    questions = list(test.questions)
    if test.ask_count and 0 < test.ask_count < len(questions):
        questions = random.sample(questions, test.ask_count)
    else:
        random.shuffle(questions)
    attempt = TestAttempt(user_id=user.id, test_id=test.id, question_ids=[item.id for item in questions])
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    ui = _ui(user)
    return {
        "attempt_id": attempt.id,
        "duration_sec": test.duration_sec,
        "title": pick(test, "title", ui),
        "disclaimer": pick(test, "disclaimer", ui),
        "started_at": attempt.started_at.isoformat(),
        "questions": [
            {
                "id": item.id,
                "type": item.type,
                "prompt": item.prompt,
                "options": item.options,
                "audio_text": item.audio_text,
                "passage": item.passage,
                "skill": item.skill,
            }
            for item in questions
        ],
    }


@router.post("/tests/attempts/{attempt_id}/submit")
def submit_test(attempt_id: int, body: AnswersIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    attempt = db.get(TestAttempt, attempt_id)
    if attempt is None or attempt.user_id != user.id:
        raise HTTPException(404, "attempt")
    if attempt.submitted_at is not None:
        raise HTTPException(400, "already submitted")
    test = db.get(Test, attempt.test_id)
    questions = {row.id: row for row in db.query(Question).filter(Question.id.in_(attempt.question_ids or [0]))}
    ordered = [questions[item] for item in attempt.question_ids if item in questions]
    given = {item.id: item.answer for item in body.answers}
    correct = 0
    topics: dict[str, dict] = {}
    details = []
    ui = _ui(user)
    for question in ordered:
        ok = is_correct(question.answer, given.get(question.id, ""), question.type)
        correct += int(ok)
        topic = question.topic or question.skill
        bucket = topics.setdefault(topic, {"topic": topic, "wrong": 0, "total": 0})
        bucket["total"] += 1
        bucket["wrong"] += int(not ok)
        details.append({"id": question.id, "correct": ok, "expected": question.answer, "explanation": pick(question, "explanation", ui), "topic": topic})
    percent = score_percent(correct, len(ordered))
    weak = [row for row in topics.values() if row["wrong"]]
    attempt.answers = [item.model_dump() for item in body.answers]
    attempt.score = percent
    attempt.correct_count = correct
    attempt.total = len(ordered)
    attempt.weak_topics = weak
    attempt.submitted_at = datetime.utcnow()
    attempt.estimate = _estimate(test, percent)
    timed_out = (attempt.submitted_at - attempt.started_at).total_seconds() > test.duration_sec + 5
    if test.kind == "placement" and test.language_id:
        level = _placement_level(correct, len(ordered))
        link = db.query(UserLanguage).filter_by(user_id=user.id, language_id=test.language_id).one_or_none()
        if link is None:
            link = UserLanguage(user_id=user.id, language_id=test.language_id, selected=True)
            db.add(link)
        link.current_level = level
    touch(db, user, minutes=max(1, test.duration_sec // 60), xp=15 if percent >= 70 else 6)
    db.commit()
    return {
        "score": percent,
        "correct": correct,
        "total": len(ordered),
        "weak_topics": weak,
        "estimate": attempt.estimate,
        "timed_out": timed_out,
        "passed": percent >= 70,
        "details": details,
        "placement_level": None if test.kind != "placement" else _placement_level(correct, len(ordered)),
    }


@router.get("/tests/history")
def test_history(user: User = Depends(get_user), db: Session = Depends(get_db)):
    ui = _ui(user)
    rows = (
        db.query(TestAttempt, Test)
        .join(Test, TestAttempt.test_id == Test.id)
        .filter(TestAttempt.user_id == user.id, TestAttempt.submitted_at.isnot(None))
        .order_by(TestAttempt.submitted_at.desc())
        .limit(40)
        .all()
    )
    return [
        {
            "id": attempt.id,
            "title": pick(test, "title", ui),
            "kind": test.kind,
            "level": test.level,
            "score": attempt.score,
            "weak_topics": attempt.weak_topics or [],
            "estimate": attempt.estimate,
            "submitted_at": attempt.submitted_at.isoformat(),
        }
        for attempt, test in rows
    ]


@router.post("/ai/chat")
def ai_chat(body: ChatIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "premium")
    clean = []
    for message in body.messages[-12:]:
        role = message.get("role")
        content = str(message.get("content") or "").strip()
        if role in {"user", "assistant"} and content:
            clean.append({"role": role, "content": content[:4000]})
    if not clean or clean[-1]["role"] != "user":
        raise HTTPException(400, "empty")
    text = ai_service.complete(db, user, "chat", body.language, body.level, _ui(user), clean)
    db.commit()
    return {"reply": text}


@router.post("/ai/exercises")
def ai_exercises(body: ChatIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    _need(db, user, "premium")
    topic = ""
    if body.messages:
        topic = str(body.messages[-1].get("content") or "")
    text = ai_service.complete(
        db,
        user,
        "exercises",
        body.language,
        body.level,
        _ui(user),
        [{"role": "user", "content": f"Create 4 short exercises about: {topic or 'the current level'}. Mix multiple choice and fill-in. After each item give the answer and a one-sentence explanation."}],
    )
    db.commit()
    return {"exercises": text}


@router.get("/billing/plans")
def plans():
    items = []
    for (plan, period), prices in PRICES.items():
        items.append({"plan": plan, "period": period, "prices": prices, "features": FEATURES[plan]})
    items.append({"plan": "free", "period": None, "prices": {}, "features": FEATURES["free"]})
    return items


@router.post("/billing/invoice")
def invoice(body: InvoiceIn, user: User = Depends(get_user)):
    if body.plan not in {"pro", "premium"} or body.period not in {"week", "month", "year"}:
        raise HTTPException(400, "unknown plan")
    return create_stars_invoice(user, body.plan, body.period)


@router.post("/payments/telegram")
def telegram_payment(body: StarsIn, request: Request, db: Session = Depends(get_db)):
    secret = request.headers.get("x-bot-secret", "")
    expected = get_settings().bot_internal_secret
    import hmac

    if not hmac.compare_digest(secret, expected):
        raise HTTPException(401, "auth")
    if body.currency != "XTR":
        raise HTTPException(400, "currency")
    payload = read_invoice_payload(body.invoice_payload)
    amount = price_for(payload["plan"], payload["period"], "XTR")
    if body.total_amount != amount:
        raise HTTPException(400, "amount mismatch")
    user = db.get(User, payload["user_id"])
    if user is None:
        raise HTTPException(404, "user")
    activate(
        db,
        user,
        plan=payload["plan"],
        period=payload["period"],
        provider="stars",
        external_id=body.telegram_payment_charge_id,
        amount=body.total_amount,
        currency="XTR",
        payload=body.invoice_payload,
    )
    db.commit()
    return {"status": "paid"}


@router.post("/payments/webhook")
async def payment_webhook(request: Request, db: Session = Depends(get_db)):
    import hashlib
    import hmac
    import json

    raw = await request.body()
    signature = request.headers.get("x-signature", "")
    expected = hmac.new(get_settings().payment_webhook_secret.encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        raise HTTPException(400, "bad signature")
    data = json.loads(raw)
    if data.get("status") != "paid":
        raise HTTPException(400, "not paid")
    currency = data.get("currency") or "TJS"
    amount = price_for(data["plan"], data["period"], currency)
    if int(data["amount"]) != amount:
        raise HTTPException(400, "amount mismatch")
    user = db.get(User, int(data["user_id"]))
    if user is None:
        raise HTTPException(404, "user")
    activate(
        db,
        user,
        plan=data["plan"],
        period=data["period"],
        provider=data.get("provider") or "external",
        external_id=str(data["order_id"]),
        amount=int(data["amount"]),
        currency=currency,
        payload=str(data["order_id"]),
    )
    db.commit()
    return {"status": "paid"}


@router.get("/certificates")
def certificates(user: User = Depends(get_user), db: Session = Depends(get_db)):
    rows = db.query(Certificate, Language).join(Language, Certificate.language_id == Language.id).filter(Certificate.user_id == user.id)
    return [_cert_out(row, language) for row, language in rows]


@router.post("/certificates")
def issue_certificate(body: CertIn, user: User = Depends(get_user), db: Session = Depends(get_db)):
    if body.level not in LEVELS:
        raise HTTPException(400, "level")
    language = _lang(db, body.language)
    existing = db.query(Certificate).filter_by(user_id=user.id, language_id=language.id, level=body.level).one_or_none()
    if existing:
        return _cert_out(existing, language)
    attempt = (
        db.query(TestAttempt)
        .join(Test, TestAttempt.test_id == Test.id)
        .filter(
            TestAttempt.user_id == user.id,
            TestAttempt.score >= 70,
            Test.language_id == language.id,
            Test.kind == "level_final",
            Test.level == body.level,
        )
        .order_by(TestAttempt.score.desc())
        .first()
    )
    if attempt is None:
        raise HTTPException(400, "final exam required")
    level = db.query(Level).filter_by(language_id=language.id, code=body.level).one()
    lesson_ids = [lesson.id for module in level.modules for lesson in module.lessons]
    done = db.query(UserProgress).filter(UserProgress.user_id == user.id, UserProgress.status == "completed", UserProgress.lesson_id.in_(lesson_ids or [0])).count()
    if done < max(1, ceil(len(lesson_ids) / 2)):
        raise HTTPException(400, "lessons required")
    number = f"MLM-{language.code.upper()}-{body.level}-{datetime.utcnow().year}-{random.randint(10000, 99999)}"
    name = " ".join(part for part in [user.first_name, user.last_name] if part)
    certificate = Certificate(
        user_id=user.id,
        language_id=language.id,
        level=body.level,
        score=attempt.score,
        number=number,
        student_name=name,
    )
    db.add(certificate)
    db.commit()
    db.refresh(certificate)
    return _cert_out(certificate, language)


@router.get("/certificates/{certificate_id}/pdf")
def certificate_pdf(certificate_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    certificate = db.get(Certificate, certificate_id)
    if certificate is None or certificate.user_id != user.id:
        raise HTTPException(404, "certificate")
    language = db.get(Language, certificate.language_id)
    try:
        payload = render_pdf(db, certificate, language)
    except FileNotFoundError as exc:
        raise HTTPException(500, "font missing") from exc
    return Response(content=payload, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{certificate.number}.pdf"'})


@router.get("/public/verify/{number}")
def verify_certificate(number: str, db: Session = Depends(get_db)):
    certificate = db.query(Certificate).filter_by(number=number).one_or_none()
    if certificate is None:
        raise HTTPException(404, "certificate")
    language = db.get(Language, certificate.language_id)
    return _cert_out(certificate, language)


def _cert_out(certificate: Certificate, language: Language) -> dict:
    return {
        "id": certificate.id,
        "number": certificate.number,
        "student_name": certificate.student_name,
        "language": language.name_en,
        "language_tg": language.name_tg,
        "language_code": language.code,
        "level": certificate.level,
        "score": certificate.score,
        "issued_at": certificate.issued_at.strftime("%d.%m.%Y"),
        "verify_url": verify_url(certificate.number),
        "kind": "internal",
    }


@router.get("/profile/activity")
def profile_activity(user: User = Depends(get_user), db: Session = Depends(get_db)):
    ui = _ui(user)
    lessons = (
        db.query(UserProgress, Lesson)
        .join(Lesson, UserProgress.lesson_id == Lesson.id)
        .filter(UserProgress.user_id == user.id, UserProgress.status == "completed")
        .order_by(UserProgress.completed_at.desc())
        .limit(12)
        .all()
    )
    payments = db.query(Payment).filter_by(user_id=user.id).order_by(Payment.created_at.desc()).limit(10).all()
    return {
        "lessons": [{"id": lesson.id, "title": pick(lesson, "title", ui), "score": progress.score} for progress, lesson in lessons],
        "payments": [
            {"id": row.id, "provider": row.provider, "amount": row.amount, "currency": row.currency, "status": row.status, "plan": row.plan, "period": row.period}
            for row in payments
        ],
    }
