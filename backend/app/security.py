import base64
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from fastapi import HTTPException

from app.config import get_settings


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or hashlib.sha256(get_settings().secret_key.encode()).digest()[:16]
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return base64.b64encode(salt + digest).decode()


def verify_password(password: str, stored: str) -> bool:
    try:
        raw = base64.b64decode(stored.encode())
    except Exception:
        return False
    salt, digest = raw[:16], raw[16:]
    check = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return hmac.compare_digest(digest, check)


def make_token(user_id: int, role: str, hours: int = 24 * 14) -> str:
    exp = int(time.time()) + hours * 3600
    payload = f"{user_id}|{role}|{exp}"
    sig = hmac.new(get_settings().secret_key.encode(), payload.encode(), hashlib.sha256).hexdigest()
    raw = f"{payload}|{sig}".encode()
    return base64.urlsafe_b64encode(raw).decode()


def read_token(token: str) -> dict:
    try:
        decoded = base64.urlsafe_b64decode(token.encode()).decode()
        user_id, role, exp, sig = decoded.split("|")
    except Exception as exc:
        raise HTTPException(401, "invalid token") from exc
    payload = f"{user_id}|{role}|{exp}"
    expected = hmac.new(get_settings().secret_key.encode(), payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig) or int(exp) < time.time():
        raise HTTPException(401, "invalid token")
    return {"uid": int(user_id), "role": role}


def verify_init_data(init_data: str) -> dict:
    token = get_settings().telegram_bot_token
    if not token:
        raise HTTPException(401, "bot token is not configured")
    parsed = dict(parse_qsl(init_data, keep_blank_values=True))
    received = parsed.pop("hash", "")
    data_check = "\n".join(f"{key}={value}" for key, value in sorted(parsed.items()))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    calculated = hmac.new(secret, data_check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated, received):
        raise HTTPException(401, "bad init data")
    auth_date = int(parsed.get("auth_date") or 0)
    if time.time() - auth_date > 60 * 60 * 24:
        raise HTTPException(401, "init data expired")
    try:
        return json.loads(parsed["user"])
    except Exception as exc:
        raise HTTPException(401, "user missing") from exc


def sign_invoice_payload(user_id: int, plan: str, period: str) -> str:
    exp = int(time.time()) + 3600
    body = f"{user_id}:{plan}:{period}:{exp}"
    sig = hmac.new(get_settings().secret_key.encode(), body.encode(), hashlib.sha256).hexdigest()[:20]
    return f"{body}:{sig}"


def read_invoice_payload(payload: str) -> dict:
    try:
        user_id, plan, period, exp, sig = payload.split(":")
    except ValueError as exc:
        raise HTTPException(400, "bad payment payload") from exc
    body = f"{user_id}:{plan}:{period}:{exp}"
    expected = hmac.new(get_settings().secret_key.encode(), body.encode(), hashlib.sha256).hexdigest()[:20]
    if not hmac.compare_digest(expected, sig):
        raise HTTPException(400, "bad payment signature")
    if int(exp) < time.time():
        raise HTTPException(400, "payment payload expired")
    return {"user_id": int(user_id), "plan": plan, "period": period}
