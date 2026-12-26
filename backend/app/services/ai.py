from datetime import datetime

import httpx
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import AiUsage, User

LEARN = {"en": "English", "ru": "Russian", "zh": "Chinese", "de": "German"}
EXPLAIN = {"tg": "Tajik", "ru": "Russian", "fa": "Persian"}


def system_prompt(learn: str, level: str, explain: str) -> str:
    return (
        "You are the AI teacher of MULTI LANGUAGE MASTER PRO, a Telegram language academy.\n"
        f"The student is learning {LEARN.get(learn, learn)} at CEFR level {level}.\n"
        f"Write explanations in {EXPLAIN.get(explain, 'Tajik')}.\n"
        "Keep the language being studied separate from the explanation language. "
        "Examples stay in the studied language; reasons and corrections are in the explanation language.\n"
        "Adapt vocabulary, speed, and grammar to the student's CEFR level.\n"
        "When correcting a sentence, quote the problem, give one better version, and explain the rule briefly.\n"
        "Do not claim that any score is an official IELTS, TOEFL, TORFL, HSK, Goethe, or CEFR certificate."
    )


def ensure_quota(db: Session, user: User) -> None:
    settings = get_settings()
    start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    used = db.query(AiUsage).filter(AiUsage.user_id == user.id, AiUsage.created_at >= start).count()
    if used >= settings.ai_daily_limit:
        raise HTTPException(429, "ai_limit")


def complete(db: Session, user: User, kind: str, learn: str, level: str, explain: str, messages: list[dict]) -> str:
    settings = get_settings()
    if not settings.ai_api_key:
        raise HTTPException(503, "ai_not_configured")
    ensure_quota(db, user)
    payload = {
        "model": settings.ai_model,
        "temperature": 0.4,
        "messages": [{"role": "system", "content": system_prompt(learn, level, explain)}, *messages],
    }
    try:
        with httpx.Client(timeout=60) as client:
            response = client.post(
                f"{settings.ai_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(502, "ai_provider_error") from exc
    if response.status_code >= 400:
        raise HTTPException(502, "ai_provider_error")
    data = response.json()
    try:
        text = data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(502, "ai_provider_error") from exc
    usage = data.get("usage") or {}
    db.add(
        AiUsage(
            user_id=user.id,
            kind=kind,
            prompt_tokens=int(usage.get("prompt_tokens") or 0),
            completion_tokens=int(usage.get("completion_tokens") or 0),
        )
    )
    return text
