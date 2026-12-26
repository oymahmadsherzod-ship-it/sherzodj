import sys

from sqlalchemy.orm import Session

from app.config import get_settings
from app.curriculum import PACKS
from app.curriculum.common import DISCLAIMER, LEVELS
from app.database import SessionLocal, init_db
from app.models import (
    AppSetting,
    Banner,
    Exercise,
    Language,
    Lesson,
    Level,
    ListeningItem,
    Module,
    Question,
    ReadingItem,
    Test,
    User,
    UserLanguage,
    VocabularyWord,
    WritingPrompt,
)
from app.security import hash_password


def seed_all(db: Session) -> None:
    if db.query(Language).first():
        print("Database already has content.")
        return
    settings = get_settings()
    db.add(AppSetting(key="admin_password_hash", value=hash_password(settings.admin_password)))
    admin = User(telegram_id=900001, first_name="Админ", role="admin", interface_lang="tg")
    student = User(telegram_id=900002, first_name="Нигора", last_name="Раҳимова", role="student", interface_lang="tg")
    db.add_all([admin, student])
    db.flush()
    languages: dict[str, Language] = {}
    for pack in PACKS:
        languages[pack["code"]] = _load_pack(db, pack)
    for code in languages:
        db.add(UserLanguage(user_id=admin.id, language_id=languages[code].id, current_level="A1", selected=True))
    for code in ("en", "de"):
        db.add(UserLanguage(user_id=student.id, language_id=languages[code].id, current_level="A1", selected=True))
    db.add_all(
        [
            Banner(
                title_tg="Академияи чор забон: англисӣ, русӣ, чинӣ ва олмонӣ.",
                title_ru="Академия четырёх языков: английский, русский, китайский и немецкий.",
                title_fa="آموزشگاه چهار زبان: انگلیسی، روسی، چینی و آلمانی.",
                link="/courses",
                sort_order=1,
            ),
            Banner(
                title_tg="Сертификати платформа расмии CEFR нест. Натиҷаи имтиҳонро дар ҳамин ҷо бинед.",
                title_ru="Сертификат платформы не является официальным CEFR. Результат экзамена смотрите здесь.",
                title_fa="گواهی پلتفرم، مدرک رسمی CEFR نیست. نتیجه آزمون را همین‌جا ببینید.",
                link="/tests",
                sort_order=2,
            ),
        ]
    )
    db.commit()
    print("Seeded MULTI LANGUAGE MASTER PRO.")


def _load_pack(db: Session, pack: dict) -> Language:
    language = Language(
        code=pack["code"],
        name_en=pack["name_en"],
        name_tg=pack["name_tg"],
        name_ru=pack["name_ru"],
        name_fa=pack["name_fa"],
        flag=pack["flag"],
        sort_order=pack["order"],
    )
    db.add(language)
    db.flush()
    levels = {}
    for index, level in enumerate(LEVELS):
        row = Level(language_id=language.id, sort_order=index, **level)
        db.add(row)
        db.flush()
        levels[level["code"]] = row
    for module_index, module in enumerate(pack["modules"]):
        module_row = Module(
            level_id=levels[module["level"]].id,
            title_en=module["title_en"],
            title_tg=module["title_tg"],
            title_ru=module["title_ru"],
            title_fa=module["title_fa"],
            skill=module.get("skill") or "mixed",
            sort_order=module_index,
        )
        db.add(module_row)
        db.flush()
        for lesson_index, lesson in enumerate(module["lessons"]):
            lesson_row = Lesson(
                module_id=module_row.id,
                title=lesson["title"],
                title_tg=lesson["title_tg"],
                title_ru=lesson.get("title_ru") or lesson["title_tg"],
                title_fa=lesson.get("title_fa") or lesson["title_tg"],
                objective_tg=lesson.get("objective_tg") or "",
                objective_ru=lesson.get("objective_ru") or "",
                objective_fa=lesson.get("objective_fa") or "",
                grammar_rule=lesson.get("grammar_rule") or "",
                explanation_tg=lesson.get("explanation_tg") or "",
                explanation_ru=lesson.get("explanation_ru") or "",
                explanation_fa=lesson.get("explanation_fa") or "",
                examples=lesson.get("examples") or [],
                pronunciation=lesson.get("pronunciation") or "",
                kind=lesson.get("kind") or "grammar",
                duration_min=lesson.get("duration_min") or 12,
                sort_order=lesson_index,
            )
            db.add(lesson_row)
            db.flush()
            for exercise_index, exercise in enumerate(lesson.get("exercises") or []):
                db.add(
                    Exercise(
                        lesson_id=lesson_row.id,
                        phase=exercise.get("phase") or "practice",
                        type=exercise["type"],
                        prompt=exercise["prompt"],
                        hint_tg=exercise.get("hint_tg") or "",
                        hint_ru=exercise.get("hint_ru") or "",
                        hint_fa=exercise.get("hint_fa") or "",
                        options=exercise.get("options"),
                        answer=str(exercise["answer"]),
                        explanation_tg=exercise.get("explanation_tg") or exercise.get("hint_tg") or "",
                        explanation_ru=exercise.get("explanation_ru") or "",
                        explanation_fa=exercise.get("explanation_fa") or "",
                        topic=exercise.get("topic") or "",
                        sort_order=exercise_index,
                    )
                )
    for word in pack.get("words") or []:
        db.add(
            VocabularyWord(
                language_id=language.id,
                word=word["word"],
                translation_tg=word["tg"],
                translation_ru=word["ru"],
                ipa=word.get("ipa") or "",
                example=word.get("example") or "",
                example_tg=word.get("example_tg") or "",
                category=word.get("category") or "general",
                cefr=word.get("cefr") or "A1",
            )
        )
    for item in pack.get("listening") or []:
        db.add(
            ListeningItem(
                language_id=language.id,
                level=item["level"],
                title=item["title"],
                title_tg=item.get("title_tg") or item["title"],
                transcript=item["transcript"],
                questions=item.get("questions") or [],
            )
        )
    for item in pack.get("reading") or []:
        db.add(
            ReadingItem(
                language_id=language.id,
                level=item["level"],
                title=item["title"],
                title_tg=item.get("title_tg") or item["title"],
                text=item["text"],
                questions=item.get("questions") or [],
            )
        )
    for item in pack.get("writing") or []:
        db.add(
            WritingPrompt(
                language_id=language.id,
                level=item["level"],
                kind=item["kind"],
                prompt_tg=item["prompt_tg"],
                prompt_ru=item.get("prompt_ru") or "",
                prompt_fa=item.get("prompt_fa") or "",
                prompt_target=item.get("prompt_target") or "",
                min_words=item.get("min_words") or 15,
                keywords=item.get("keywords") or [],
            )
        )
    for item in pack.get("tests") or []:
        test = Test(
            language_id=language.id,
            level=item.get("level") or "",
            kind=item["kind"],
            title_tg=item["title_tg"],
            title_ru=item.get("title_ru") or item["title_tg"],
            title_fa=item.get("title_fa") or item["title_tg"],
            duration_sec=item.get("duration_sec") or 600,
            ask_count=item.get("ask_count") or len(item.get("questions") or []),
            is_exam=bool(item.get("is_exam")),
            exam_family=item.get("exam_family"),
            disclaimer_tg=item.get("disclaimer_tg") or (DISCLAIMER["tg"] if item.get("is_exam") else ""),
            disclaimer_ru=item.get("disclaimer_ru") or (DISCLAIMER["ru"] if item.get("is_exam") else ""),
            disclaimer_fa=item.get("disclaimer_fa") or (DISCLAIMER["fa"] if item.get("is_exam") else ""),
        )
        db.add(test)
        db.flush()
        for index, quest in enumerate(item.get("questions") or []):
            db.add(
                Question(
                    test_id=test.id,
                    skill=quest.get("skill") or "grammar",
                    type=quest["type"],
                    topic=quest.get("topic") or "",
                    prompt=quest["prompt"],
                    options=quest.get("options"),
                    answer=str(quest["answer"]),
                    explanation_tg=quest.get("explanation_tg") or "",
                    explanation_ru=quest.get("explanation_ru") or "",
                    explanation_fa=quest.get("explanation_fa") or "",
                    audio_text=quest.get("audio_text"),
                    passage=quest.get("passage"),
                    sort_order=index,
                )
            )
    return language


def main() -> None:
    if "--reset" in sys.argv:
        from app.database import Base, engine

        Base.metadata.drop_all(bind=engine)
    init_db()
    db = SessionLocal()
    try:
        seed_all(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
