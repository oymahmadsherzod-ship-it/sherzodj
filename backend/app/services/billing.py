from datetime import datetime

import httpx
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Payment, Subscription, User
from app.security import sign_invoice_payload
from app.services.access import PRICES, expiry_for


def price_for(plan: str, period: str, currency: str) -> int:
    try:
        return PRICES[(plan, period)][currency]
    except KeyError as exc:
        raise HTTPException(400, "unknown plan") from exc


def activate(
    db: Session,
    user: User,
    *,
    plan: str,
    period: str,
    provider: str,
    external_id: str | None,
    amount: int,
    currency: str,
    payload: str,
) -> Subscription:
    if external_id:
        existing = db.query(Payment).filter_by(external_id=external_id).one_or_none()
        if existing:
            return db.query(Subscription).filter_by(user_id=user.id).one()
    now = datetime.utcnow()
    sub = db.query(Subscription).filter_by(user_id=user.id).one_or_none()
    start = now
    if sub and sub.plan == plan and sub.expires_at and sub.expires_at > now:
        start = sub.expires_at
    if sub is None:
        sub = Subscription(user_id=user.id)
        db.add(sub)
    sub.plan = plan
    sub.period = period
    sub.status = "active"
    sub.provider = provider
    sub.expires_at = expiry_for(period, start)
    sub.updated_at = now
    db.add(
        Payment(
            user_id=user.id,
            provider=provider,
            amount=amount,
            currency=currency,
            status="paid",
            external_id=external_id,
            payload=payload,
            plan=plan,
            period=period,
        )
    )
    return sub


def create_stars_invoice(user: User, plan: str, period: str) -> dict:
    settings = get_settings()
    amount = price_for(plan, period, "XTR")
    payload = sign_invoice_payload(user.id, plan, period)
    if not settings.telegram_bot_token:
        return {"payload": payload, "amount": amount, "currency": "XTR", "invoice_link": None}
    body = {
        "title": f"MLM {plan.upper()} / {period}",
        "description": "MULTI LANGUAGE MASTER PRO subscription. Internal access only.",
        "payload": payload,
        "currency": "XTR",
        "prices": [{"label": f"{plan} {period}", "amount": amount}],
    }
    try:
        with httpx.Client(timeout=20) as client:
            response = client.post(
                f"https://api.telegram.org/bot{settings.telegram_bot_token}/createInvoiceLink",
                json=body,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(502, "telegram_invoice_failed") from exc
    data = response.json()
    if not data.get("ok"):
        raise HTTPException(502, "telegram_invoice_failed")
    return {"payload": payload, "amount": amount, "currency": "XTR", "invoice_link": data["result"]}
