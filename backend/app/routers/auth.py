from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import AppSetting, User
from app.security import make_token, verify_init_data, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


class TelegramIn(BaseModel):
    init_data: str


class DevIn(BaseModel):
    telegram_id: int


class PasswordIn(BaseModel):
    password: str


def _token(user: User) -> dict:
    return {"token": make_token(user.id, user.role), "role": user.role, "first_name": user.first_name}


def _upsert(db: Session, telegram_id: int, first_name: str, last_name: str | None, username: str | None, photo_url: str | None) -> User:
    settings = get_settings()
    user = db.query(User).filter_by(telegram_id=telegram_id).one_or_none()
    if user is None:
        user = User(telegram_id=telegram_id, first_name=first_name or "Student")
        db.add(user)
    if first_name:
        user.first_name = first_name
    user.last_name = last_name
    user.username = username
    user.photo_url = photo_url
    if telegram_id in settings.admin_ids:
        user.role = "admin"
    db.commit()
    db.refresh(user)
    return user


@router.post("/telegram")
def telegram_auth(body: TelegramIn, db: Session = Depends(get_db)):
    profile = verify_init_data(body.init_data)
    user = _upsert(
        db,
        int(profile["id"]),
        profile.get("first_name") or "",
        profile.get("last_name"),
        profile.get("username"),
        profile.get("photo_url"),
    )
    return _token(user)


@router.post("/dev")
def dev_auth(body: DevIn, db: Session = Depends(get_db)):
    if not get_settings().dev_mode:
        raise HTTPException(404, "not found")
    user = db.query(User).filter_by(telegram_id=body.telegram_id).one_or_none()
    if user is None:
        name = "Админ" if body.telegram_id in get_settings().admin_ids else "Student"
        user = _upsert(db, body.telegram_id, name, None, None, None)
    return _token(user)


@router.post("/admin")
def admin_password(body: PasswordIn, db: Session = Depends(get_db)):
    stored = db.get(AppSetting, "admin_password_hash")
    if stored is None or not verify_password(body.password, stored.value):
        raise HTTPException(401, "auth")
    user = db.query(User).filter_by(role="admin").order_by(User.id).first()
    if user is None:
        raise HTTPException(401, "auth")
    return _token(user)
