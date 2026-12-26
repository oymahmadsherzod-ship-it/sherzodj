from datetime import datetime, timedelta

PRICES = {
    ("pro", "week"): {"XTR": 75, "TJS": 25},
    ("pro", "month"): {"XTR": 200, "TJS": 70},
    ("pro", "year"): {"XTR": 1600, "TJS": 560},
    ("premium", "week"): {"XTR": 120, "TJS": 40},
    ("premium", "month"): {"XTR": 350, "TJS": 120},
    ("premium", "year"): {"XTR": 2800, "TJS": 960},
}

PERIODS = {"week": 7, "month": 30, "year": 365}
FREE_LESSONS = 2
FREE_VOCAB = 40

FEATURES = {
    "free": {
        "lessons": "limited",
        "vocab": "limited",
        "listening": False,
        "reading": False,
        "tests": "basic",
        "ai": False,
        "speaking_ai": False,
        "writing_ai": False,
    },
    "pro": {
        "lessons": "all",
        "vocab": "all",
        "listening": True,
        "reading": True,
        "tests": "all",
        "ai": False,
        "speaking_ai": False,
        "writing_ai": False,
    },
    "premium": {
        "lessons": "all",
        "vocab": "all",
        "listening": True,
        "reading": True,
        "tests": "all",
        "ai": True,
        "speaking_ai": True,
        "writing_ai": True,
    },
}


def effective_plan(subscription) -> str:
    if subscription is None or subscription.status != "active":
        return "free"
    if subscription.plan in {"pro", "premium"}:
        if subscription.expires_at and subscription.expires_at < datetime.utcnow():
            return "free"
        return subscription.plan
    return "free"


def expiry_for(period: str, start: datetime | None = None) -> datetime:
    base = start or datetime.utcnow()
    return base + timedelta(days=PERIODS[period])


def basic_test(kind: str) -> bool:
    return kind in {"placement", "grammar", "vocabulary"}
