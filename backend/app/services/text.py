def pick(source, field: str, lang: str) -> str:
    if isinstance(source, dict):
        getter = source.get
    else:
        getter = lambda key: getattr(source, key, "")
    for code in (lang, "tg", "ru", "fa"):
        value = getter(f"{field}_{code}")
        if value:
            return value
    return ""


def ui_lang(value: str | None) -> str:
    return value if value in {"tg", "ru", "fa"} else "tg"
