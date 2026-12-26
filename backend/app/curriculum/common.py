LEVELS = [
    {
        "code": "A1",
        "title_en": "Beginner",
        "title_tg": "Оғоз",
        "title_ru": "Начальный",
        "title_fa": "مبتدی",
        "description_tg": "Ибораҳои одӣ, муаррифӣ ва ҷумлаҳои хеле кӯтоҳ.",
        "description_ru": "Простые фразы, знакомство и очень короткие предложения.",
        "description_fa": "عبارت‌های ساده، معرفی و جمله‌های خیلی کوتاه.",
    },
    {
        "code": "A2",
        "title_en": "Elementary",
        "title_tg": "Поя",
        "title_ru": "Элементарный",
        "title_fa": "پایه",
        "description_tg": "Гузаштаи одӣ, муқоиса ва мавзӯъҳои ҳаррӯза.",
        "description_ru": "Простое прошедшее, сравнение и бытовые темы.",
        "description_fa": "گذشته ساده، مقایسه و موضوع‌های روزمره.",
    },
    {
        "code": "B1",
        "title_en": "Intermediate",
        "title_tg": "Миёна",
        "title_ru": "Средний",
        "title_fa": "متوسط",
        "description_tg": "Пайвасти замонҳо ва шарҳи таҷриба.",
        "description_ru": "Связка времён и рассказ об опыте.",
        "description_fa": "ربط زمان‌ها و توضیح تجربه.",
    },
    {
        "code": "B2",
        "title_en": "Upper Intermediate",
        "title_tg": "Миёнаи боло",
        "title_ru": "Выше среднего",
        "title_fa": "فوق متوسط",
        "description_tg": "Сохторҳои мураккабтар ва услуби расмӣ.",
        "description_ru": "Более сложные конструкции и официальный стиль.",
        "description_fa": "ساخت‌های پیچیده‌تر و سبک رسمی.",
    },
    {
        "code": "C1",
        "title_en": "Advanced",
        "title_tg": "Пешрафта",
        "title_ru": "Продвинутый",
        "title_fa": "پیشرفته",
        "description_tg": "Нозуки маъно, шартҳои омехта ва исбот.",
        "description_ru": "Оттенки значения, смешанные условия и аргументация.",
        "description_fa": "ظرافت معنا، شرط‌های ترکیبی و استدلال.",
    },
    {
        "code": "C2",
        "title_en": "Proficiency",
        "title_tg": "Олӣ",
        "title_ru": "Свободное владение",
        "title_fa": "تسلط",
        "description_tg": "Дақиқии услуб, таъкид ва ибораҳои устувор.",
        "description_ru": "Точность стиля, эмфаза и устойчивые обороты.",
        "description_fa": "دقت سبک، تأکید و عبارت‌های ثابت.",
    },
]

DISCLAIMER = {
    "tg": "Ин натиҷа тахмини ҳамин машқи кӯтоҳ аст ва сертификати расмии IELTS, TOEFL, TORFL, HSK, Goethe ё CEFR нест.",
    "ru": "Это оценка только этого короткого упражнения, а не официальный сертификат IELTS, TOEFL, ТРКИ, HSK, Goethe или CEFR.",
    "fa": "این فقط تخمین همین تمرین کوتاه است و گواهی رسمی IELTS، TOEFL، TORFL، HSK، Goethe یا CEFR نیست.",
}


def mcq(prompt, answer, options, topic, tg, ru, fa, phase="practice"):
    return _ex("mcq", prompt, answer, options, topic, tg, ru, fa, phase)


def fill(prompt, answer, topic, tg, ru, fa, phase="practice"):
    return _ex("fill", prompt, answer, None, topic, tg, ru, fa, phase)


def tf(prompt, answer, topic, tg, ru, fa, phase="practice"):
    return _ex("tf", prompt, "true" if answer else "false", ["true", "false"], topic, tg, ru, fa, phase)


def _ex(kind, prompt, answer, options, topic, tg, ru, fa, phase):
    return {
        "phase": phase,
        "type": kind,
        "prompt": prompt,
        "answer": answer,
        "options": options,
        "topic": topic,
        "hint_tg": tg,
        "hint_ru": ru,
        "hint_fa": fa,
        "explanation_tg": tg,
        "explanation_ru": ru,
        "explanation_fa": fa,
    }


def question(prompt, answer, topic, tg, ru, fa, options=None, kind="mcq", skill="grammar", audio=None, passage=None):
    return {
        "type": kind,
        "skill": skill,
        "topic": topic,
        "prompt": prompt,
        "answer": answer if kind != "tf" else ("true" if answer is True else "false" if answer is False else answer),
        "options": options if kind != "tf" else ["true", "false"],
        "explanation_tg": tg,
        "explanation_ru": ru,
        "explanation_fa": fa,
        "audio_text": audio,
        "passage": passage,
    }
