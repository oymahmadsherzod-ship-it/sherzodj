import json
import pathlib
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent
LANG_FILE = ROOT / "languages.js"
OUT_FILE = ROOT / "teacher_phrases.js"

GOOGLE_CODE = {
    "zh": "zh-CN",
    "he": "iw",
    "jv": "jw",
    "fil": "tl",
    "nb": "no",
    "nn": "no",
    "yue": "zh-TW",
    "wuu": "zh-CN",
    "lzh": "zh-TW",
    "nan": "zh-TW",
    "hak": "zh-TW",
    "prs": "fa",
    "ckb": "ckb",
}

OVERRIDES = {
    "tg": {
        "greet": "Салом! Ман {name} ҳастам — устоди шумо. Биёед якҷоя омӯзем!",
        "answer": "Саволи хуб дар бораи «{question}»! Ман {name}. Ҳар рӯз 15 дақиқа бо ман машқ кунед.",
    },
    "en": {
        "greet": "Hello! I am {name}, your AI teacher. Let's practice together!",
        "answer": "Good question about \"{question}\". I am {name}. Practice with me for 15 minutes.",
    },
    "ru": {
        "greet": "Привет! Я {name}, твой учитель. Давай учить язык вместе!",
        "answer": "Хороший вопрос про «{question}»! Я {name}. Занимайтесь со мной по 15 минут.",
    },
    "de": {
        "greet": "Hallo! Ich bin {name}, dein Lehrer. Lass uns zusammen lernen!",
        "answer": "Gute Frage zu „{question}“! Ich bin {name}. Übe jeden Tag 15 Minuten mit mir.",
    },
    "es": {
        "greet": "¡Hola! Soy {name}, tu profesor. ¡Practiquemos juntos!",
        "answer": "¡Buena pregunta sobre \"{question}\"! Soy {name}. Practica 15 minutos conmigo.",
    },
    "fr": {
        "greet": "Bonjour ! Je suis {name}, ton professeur. Apprenons ensemble !",
        "answer": "Excellente question sur « {question} » ! Je suis {name}. Pratique 15 minutes avec moi.",
    },
    "zh": {
        "greet": "你好！我是你的老师{name}。我们一起学习吧！",
        "answer": "关于“{question}”的好问题！我是{name}。每天和我练习15分钟。",
    },
    "uz": {
        "greet": "Salom! Men {name}man — sizning ustozingiz. Keling, birga o‘rganamiz!",
        "answer": "«{question}» haqida yaxshi savol! Men {name}. Har kuni men bilan 15 daqiqa mashq qiling.",
    },
}

GREET_SRC = "Hello! I am ZXNAMEZX, your teacher. Let us learn together!"
ANSWER_SRC = "Good question about ZXQZX! I am ZXNAMEZX. Practice with me for 15 minutes every day."


def load_languages():
    raw = LANG_FILE.read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";")
    return json.loads(raw)


def translate(text, code):
    targets = [code]
    mapped = GOOGLE_CODE.get(code)
    if mapped and mapped not in targets:
        targets.append(mapped)
    last_error = None
    for target in targets:
        query = urllib.parse.urlencode(
            {"client": "gtx", "sl": "en", "tl": target, "dt": "t", "q": text}
        )
        url = "https://translate.googleapis.com/translate_a/single?" + query
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(req, timeout=25) as response:
                data = json.loads(response.read().decode("utf-8"))
            return "".join(part[0] for part in data[0] if part and part[0])
        except Exception as error:
            last_error = error
            time.sleep(0.4)
    raise last_error


def restore(text, token, placeholder):
    if token in text:
        return text.replace(token, placeholder)
    compact = token.replace("ZX", "")
    if compact and compact in text:
        return text.replace(compact, placeholder)
    return text + " " + placeholder


def pack_for(code):
    if code in OVERRIDES:
        return OVERRIDES[code]
    greet = restore(translate(GREET_SRC, code), "ZXNAMEZX", "{name}")
    time.sleep(0.12)
    answer = restore(translate(ANSWER_SRC, code), "ZXNAMEZX", "{name}")
    answer = restore(answer, "ZXQZX", "{question}")
    time.sleep(0.12)
    return {"greet": greet, "answer": answer}


def main():
    phrases = {}
    failed = []
    languages = load_languages()
    for index, item in enumerate(languages, start=1):
        code = item["code"]
        try:
            phrases[code] = pack_for(code)
            print(f"{index}/{len(languages)} {code} ok", flush=True)
        except Exception as error:
            failed.append(code)
            phrases[code] = {
                "greet": OVERRIDES["en"]["greet"],
                "answer": OVERRIDES["en"]["answer"],
            }
            print(f"{index}/{len(languages)} {code} FAIL {error}", flush=True)
    body = json.dumps(phrases, ensure_ascii=False, indent=2)
    OUT_FILE.write_text("window.TEACHER_PHRASES = " + body + ";\n", encoding="utf-8")
    print("wrote", OUT_FILE, "failed", failed)


if __name__ == "__main__":
    main()
