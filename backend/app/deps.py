from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Subscription, User
from app.security import read_token
from app.services.access import effective_plan


def get_user(authorization: str | None = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "auth")
    payload = read_token(authorization.split(" ", 1)[1].strip())
    user = db.get(User, payload["uid"])
    if user is None:
        raise HTTPException(401, "auth")
    return user


def get_admin(user: User = Depends(get_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "admin")
    return user


def current_plan(db: Session, user: User) -> str:
    subscription = db.query(Subscription).filter_by(user_id=user.id).one_or_none()
    return effective_plan(subscription)
