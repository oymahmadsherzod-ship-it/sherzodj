from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.models import ActivityLog, User


def touch(db: Session, user: User, *, minutes: int = 0, xp: int = 0, lessons: int = 0, reviews: int = 0) -> None:
    today = date.today()
    if user.last_active_date != today:
        yesterday = today - timedelta(days=1)
        user.streak = (user.streak or 0) + 1 if user.last_active_date == yesterday else 1
        user.last_active_date = today
    user.xp = (user.xp or 0) + xp
    row = db.query(ActivityLog).filter_by(user_id=user.id, day=today).one_or_none()
    if row is None:
        row = ActivityLog(user_id=user.id, day=today)
        db.add(row)
    row.minutes = (row.minutes or 0) + minutes
    row.xp = (row.xp or 0) + xp
    row.lessons = (row.lessons or 0) + lessons
    row.reviews = (row.reviews or 0) + reviews
