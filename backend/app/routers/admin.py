import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_admin
from app.models import (
    Banner,
    Certificate,
    Exercise,
    Language,
    Lesson,
    Level,
    ListeningItem,
    Module,
    Payment,
    Question,
    Subscription,
    Test,
    TestAttempt,
    User,
    UserProgress,
    VocabularyWord,
)
from app.services.billing import activate
from app.services.certs import storage_dir

router = APIRouter(tags=["admin"])


class WordIn(BaseModel):
    language_code: str
    word: str
    translation_tg: str
    translation_ru: str
    ipa: str = ""
    example: str = ""
    example_tg: str = ""
    category: str = "general"
    cefr: str = "A1"
    audio_url: str | None = None


class LessonIn(BaseModel):
    module_id: int
    title: str
    title_tg: str
    grammar_rule: str = ""
    explanation_tg: str = ""
    explanation_ru: str = ""
    explanation_fa: str = ""
    objective_tg: str = ""
    pronunciation: str = ""
    kind: str = "grammar"
    duration_min: int = 12


class ExerciseIn(BaseModel):
    phase: str = "practice"
    type: str
    prompt: str
    answer: str
    options: list[str] | None = None
    explanation_tg: str = ""
    topic: str = ""


class LessonFullIn(LessonIn):
    exercises: list[ExerciseIn] = []


class BannerIn(BaseModel):
    title_tg: str
    title_ru: str = ""
    title_fa: str = ""
    link: str = ""
    active: bool = True


class GrantIn(BaseModel):
    plan: str
    period: str = "month"


class RoleIn(BaseModel):
    role: str


class TestIn(BaseModel):
    language_code: str
    level: str = "A1"
    kind: str
    title_tg: str
    title_ru: str = ""
    title_fa: str = ""
    duration_sec: int = 600
    is_exam: bool = False
    exam_family: str | None = None
    questions: list[ExerciseIn]


class ListeningIn(BaseModel):
    language_code: str
    level: str
    title: str
    title_tg: str = ""
    transcript: str
    audio_url: str | None = None
    questions: list[dict] = []


class LanguageIn(BaseModel):
    code: str
    name_en: str
    name_tg: str
    name_ru: str
    name_fa: str
    flag: str = ""


def _language(db: Session, code: str) -> Language:
    row = db.query(Language).filter_by(code=code).one_or_none()
    if row is None:
        raise HTTPException(404, "language")
    return row


@router.get("/stats")
def stats(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    today = datetime.utcnow().date()
    return {
        "users": db.query(User).count(),
        "lessons": db.query(Lesson).count(),
        "words": db.query(VocabularyWord).count(),
        "active_subscriptions": db.query(Subscription).filter(Subscription.plan.in_(["pro", "premium"]), Subscription.status == "active").count(),
        "lessons_completed": db.query(UserProgress).filter_by(status="completed").count(),
        "tests_today": db.query(TestAttempt).filter(TestAttempt.submitted_at.isnot(None), TestAttempt.submitted_at >= datetime.combine(today, datetime.min.time())).count(),
        "payments": db.query(Payment).count(),
    }


@router.get("/users")
def users(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    rows = []
    for user in db.query(User).order_by(User.id):
        sub = db.query(Subscription).filter_by(user_id=user.id).one_or_none()
        rows.append(
            {
                "id": user.id,
                "telegram_id": user.telegram_id,
                "name": " ".join(part for part in [user.first_name, user.last_name] if part),
                "role": user.role,
                "xp": user.xp,
                "streak": user.streak,
                "plan": "free" if sub is None else sub.plan,
                "expires_at": None if sub is None or sub.expires_at is None else sub.expires_at.isoformat(),
            }
        )
    return rows


@router.patch("/users/{user_id}")
def set_role(user_id: int, body: RoleIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    if body.role not in {"student", "admin"}:
        raise HTTPException(400, "role")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "user")
    user.role = body.role
    db.commit()
    return {"role": user.role}


@router.post("/users/{user_id}/subscription")
def grant(user_id: int, body: GrantIn, db: Session = Depends(get_db), admin: User = Depends(get_admin)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "user")
    if body.plan == "free":
        sub = db.query(Subscription).filter_by(user_id=user.id).one_or_none()
        if sub:
            sub.plan = "free"
            sub.status = "active"
            sub.expires_at = None
            sub.provider = "admin"
        db.commit()
        return {"plan": "free"}
    if body.plan not in {"pro", "premium"} or body.period not in {"week", "month", "year"}:
        raise HTTPException(400, "unknown plan")
    activate(
        db,
        user,
        plan=body.plan,
        period=body.period,
        provider="admin",
        external_id=f"admin-{admin.id}-{user.id}-{uuid.uuid4().hex[:8]}",
        amount=0,
        currency="GRANT",
        payload="admin grant",
    )
    db.commit()
    sub = db.query(Subscription).filter_by(user_id=user.id).one()
    return {"plan": sub.plan, "expires_at": sub.expires_at.isoformat()}


@router.get("/vocabulary")
def words(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    rows = db.query(VocabularyWord, Language).join(Language).order_by(VocabularyWord.id.desc()).limit(300)
    return [
        {
            "id": word.id,
            "language": language.code,
            "word": word.word,
            "translation_tg": word.translation_tg,
            "translation_ru": word.translation_ru,
            "ipa": word.ipa,
            "example": word.example,
            "example_tg": word.example_tg,
            "category": word.category,
            "cefr": word.cefr,
            "audio_url": word.audio_url,
        }
        for word, language in rows
    ]


@router.post("/vocabulary")
def add_word(body: WordIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    language = _language(db, body.language_code)
    row = VocabularyWord(
        language_id=language.id,
        word=body.word,
        translation_tg=body.translation_tg,
        translation_ru=body.translation_ru,
        ipa=body.ipa,
        example=body.example,
        example_tg=body.example_tg,
        category=body.category,
        cefr=body.cefr,
        audio_url=body.audio_url,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id}


@router.patch("/vocabulary/{word_id}")
def edit_word(word_id: int, body: WordIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    row = db.get(VocabularyWord, word_id)
    if row is None:
        raise HTTPException(404, "word")
    language = _language(db, body.language_code)
    row.language_id = language.id
    for field in ("word", "translation_tg", "translation_ru", "ipa", "example", "example_tg", "category", "cefr", "audio_url"):
        setattr(row, field, getattr(body, field))
    db.commit()
    return {"id": row.id}


@router.delete("/vocabulary/{word_id}")
def delete_word(word_id: int, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    row = db.get(VocabularyWord, word_id)
    if row is None:
        raise HTTPException(404, "word")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/modules")
def modules(lang: str, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    language = _language(db, lang)
    rows = []
    for level in sorted(language.levels, key=lambda item: item.sort_order):
        for module in sorted(level.modules, key=lambda item: item.sort_order):
            rows.append({"id": module.id, "level": level.code, "title": module.title_tg})
    return rows


@router.post("/lessons")
def add_lesson(body: LessonFullIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    if db.get(Module, body.module_id) is None:
        raise HTTPException(404, "module")
    lesson = Lesson(
        module_id=body.module_id,
        title=body.title,
        title_tg=body.title_tg,
        grammar_rule=body.grammar_rule,
        explanation_tg=body.explanation_tg,
        explanation_ru=body.explanation_ru,
        explanation_fa=body.explanation_fa,
        objective_tg=body.objective_tg,
        pronunciation=body.pronunciation,
        kind=body.kind,
        duration_min=body.duration_min,
        examples=[],
    )
    db.add(lesson)
    db.flush()
    for index, exercise in enumerate(body.exercises):
        db.add(
            Exercise(
                lesson_id=lesson.id,
                phase=exercise.phase,
                type=exercise.type,
                prompt=exercise.prompt,
                answer=exercise.answer,
                options=exercise.options,
                explanation_tg=exercise.explanation_tg,
                topic=exercise.topic,
                sort_order=index,
            )
        )
    db.commit()
    return {"id": lesson.id}


@router.delete("/lessons/{lesson_id}")
def delete_lesson(lesson_id: int, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(404, "lesson")
    db.delete(lesson)
    db.commit()
    return {"deleted": True}


@router.post("/listening")
def add_listening(body: ListeningIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    language = _language(db, body.language_code)
    row = ListeningItem(
        language_id=language.id,
        level=body.level,
        title=body.title,
        title_tg=body.title_tg or body.title,
        transcript=body.transcript,
        audio_url=body.audio_url,
        questions=body.questions,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id}


@router.post("/languages")
def add_language(body: LanguageIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    if db.query(Language).filter_by(code=body.code).first():
        raise HTTPException(400, "exists")
    language = Language(**body.model_dump(), sort_order=100)
    db.add(language)
    db.flush()
    for index, code in enumerate(["A1", "A2", "B1", "B2", "C1", "C2"]):
        db.add(
            Level(
                language_id=language.id,
                code=code,
                title_en=code,
                title_tg=code,
                title_ru=code,
                title_fa=code,
                sort_order=index,
            )
        )
    db.commit()
    return {"id": language.id}


@router.get("/banners")
def banners(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    return [
        {"id": row.id, "title_tg": row.title_tg, "title_ru": row.title_ru, "title_fa": row.title_fa, "link": row.link, "active": row.active}
        for row in db.query(Banner).order_by(Banner.sort_order)
    ]


@router.post("/banners")
def add_banner(body: BannerIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    row = Banner(**body.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id}


@router.patch("/banners/{banner_id}")
def edit_banner(banner_id: int, body: BannerIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    row = db.get(Banner, banner_id)
    if row is None:
        raise HTTPException(404, "banner")
    for key, value in body.model_dump().items():
        setattr(row, key, value)
    db.commit()
    return {"id": row.id}


@router.post("/tests")
def add_test(body: TestIn, db: Session = Depends(get_db), _: User = Depends(get_admin)):
    language = _language(db, body.language_code)
    test = Test(
        language_id=language.id,
        level=body.level,
        kind=body.kind,
        title_tg=body.title_tg,
        title_ru=body.title_ru or body.title_tg,
        title_fa=body.title_fa or body.title_tg,
        duration_sec=body.duration_sec,
        ask_count=len(body.questions),
        is_exam=body.is_exam,
        exam_family=body.exam_family,
    )
    db.add(test)
    db.flush()
    for index, question in enumerate(body.questions):
        db.add(
            Question(
                test_id=test.id,
                type=question.type,
                prompt=question.prompt,
                answer=question.answer,
                options=question.options,
                explanation_tg=question.explanation_tg,
                topic=question.topic,
                skill=body.kind,
                sort_order=index,
            )
        )
    db.commit()
    return {"id": test.id}


@router.get("/results")
def results(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    rows = (
        db.query(TestAttempt, Test, User)
        .join(Test, TestAttempt.test_id == Test.id)
        .join(User, TestAttempt.user_id == User.id)
        .filter(TestAttempt.submitted_at.isnot(None))
        .order_by(TestAttempt.submitted_at.desc())
        .limit(50)
    )
    return [
        {
            "student": user.first_name,
            "test": test.title_tg,
            "score": attempt.score,
            "weak_topics": attempt.weak_topics or [],
            "submitted_at": attempt.submitted_at.isoformat(),
        }
        for attempt, test, user in rows
    ]


@router.get("/payments")
def payments(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    return [
        {"id": row.id, "user_id": row.user_id, "provider": row.provider, "amount": row.amount, "currency": row.currency, "status": row.status, "plan": row.plan, "period": row.period}
        for row in db.query(Payment).order_by(Payment.id.desc()).limit(50)
    ]


@router.get("/certificates")
def certificates(db: Session = Depends(get_db), _: User = Depends(get_admin)):
    rows = db.query(Certificate, Language).join(Language, Certificate.language_id == Language.id).order_by(Certificate.id.desc())
    return [
        {"id": certificate.id, "number": certificate.number, "student_name": certificate.student_name, "language": language.code, "level": certificate.level, "score": certificate.score}
        for certificate, language in rows
    ]


@router.post("/upload")
def upload(kind: str = "audio", file: UploadFile = File(...), _: User = Depends(get_admin)):
    if kind not in {"audio", "images", "certificates"}:
        raise HTTPException(400, "kind")
    folder = storage_dir() / kind
    folder.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "file").suffix.lower()
    if suffix not in {".mp3", ".wav", ".ogg", ".m4a", ".png", ".jpg", ".jpeg", ".webp", ".pdf"}:
        raise HTTPException(400, "file type")
    name = f"{uuid.uuid4().hex}{suffix}"
    target = folder / name
    target.write_bytes(file.file.read())
    return {"url": f"/media/{kind}/{name}"}
