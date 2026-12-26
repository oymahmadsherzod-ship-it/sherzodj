import re
import unicodedata


def normalize(value: str) -> str:
    text = unicodedata.normalize("NFKC", value or "")
    text = text.replace("’", "'").replace("`", "'")
    text = text.strip().casefold()
    text = text.replace("ё", "е")
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[.?!。！？,،]+$", "", text)
    return text


def is_correct(expected: str, given: str, kind: str) -> bool:
    given_n = normalize(given)
    expected_n = normalize(expected)
    if kind == "tf":
        if expected_n == "true":
            return given_n in {"true", "1", "ҳа", "да", "بله", "yes"}
        if expected_n == "false":
            return given_n in {"false", "0", "не", "нет", "خیر", "no"}
        return False
    options = [normalize(part) for part in (expected or "").split("|") if part.strip()]
    return normalize(given) in options


def score_percent(correct: int, total: int) -> int:
    if total <= 0:
        return 0
    return round(100 * correct / total)


def structure_score(text: str, min_words: int, keywords: list[str]) -> dict:
    words = re.findall(r"\w+", text or "", flags=re.UNICODE)
    count = len(words)
    lowered = normalize(text)
    hits = [word for word in keywords if normalize(word) in lowered]
    length_points = 40 if count >= min_words else round(40 * count / max(min_words, 1))
    keyword_points = 0 if not keywords else round(40 * len(hits) / len(keywords))
    sentence_points = 20 if re.search(r"[.?!。]", text or "") or count >= 8 else 8
    total = min(100, length_points + keyword_points + sentence_points)
    return {
        "score": total,
        "words": count,
        "keywords_hit": hits,
        "keywords_total": len(keywords),
        "min_words": min_words,
    }


def speech_overlap(expected: str, heard: str, language: str) -> int:
    if language == "zh":
        exp = [ch for ch in expected if "\u4e00" <= ch <= "\u9fff"]
        got = set(ch for ch in heard if "\u4e00" <= ch <= "\u9fff")
        if not exp:
            return 0
        return round(100 * sum(1 for ch in exp if ch in got) / len(exp))
    exp_words = [normalize(w) for w in re.findall(r"[\w']+", expected, flags=re.UNICODE) if w]
    got = {normalize(w) for w in re.findall(r"[\w']+", heard, flags=re.UNICODE)}
    if not exp_words:
        return 0
    return round(100 * sum(1 for word in exp_words if word in got) / len(exp_words))
