import hashlib
import hmac
import json
import os
import tempfile
from pathlib import Path

db_path = Path(tempfile.gettempdir()) / "mlm-pytest.db"
if db_path.exists():
    db_path.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
os.environ["DEV_MODE"] = "true"
os.environ["SECRET_KEY"] = "test-secret"
os.environ["ADMIN_PASSWORD"] = "test-admin-pass"
os.environ["BOT_INTERNAL_SECRET"] = "bot-secret"
os.environ["PAYMENT_WEBHOOK_SECRET"] = "pay-secret"
os.environ["AI_API_KEY"] = ""

from fastapi.testclient import TestClient

from app.database import SessionLocal, init_db
from app.main import app
from app.models import Exercise, Language, Question, Test
from app.seed import seed_all
from app.services.grading import is_correct, speech_overlap
from app.services.srs import review

init_db()
_db = SessionLocal()
seed_all(_db)
_db.close()
client = TestClient(app)


def token(telegram_id: int) -> dict:
    response = client.post("/api/auth/dev", json={"telegram_id": telegram_id})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['token']}"}


def test_grading_and_srs():
    assert is_correct("is", " IS. ", "mcq")
    assert is_correct("am|I'm", "i'm", "fill")
    assert is_correct("true", "ҳа", "tf")
    assert not is_correct("false", "да", "tf")
    assert speech_overlap("I am Nina", "i am nina", "en") == 100
    card = review(2.5, 0, 0, 4)
    assert card["interval_days"] == 1
    again = review(2.5, 10, 3, 1)
    assert again["repetitions"] == 0


def test_student_learns_and_receives_internal_certificate():
    headers = token(900002)
    dashboard = client.get("/api/dashboard", headers=headers)
    assert dashboard.status_code == 200
    body = dashboard.json()
    assert body["user"]["first_name"] == "Нигора"
    assert body["needs_languages"] is False
    assert {item["code"] for item in body["languages"]} == {"en", "de"}
    academy = client.get("/api/academy/en", headers=headers).json()
    lessons = [lesson for module in academy["levels"][0]["modules"] for lesson in module["lessons"]]
    assert lessons[0]["locked"] is False
    assert lessons[2]["locked"] is True
    locked = client.get(f"/api/lessons/{lessons[2]['id']}", headers=headers)
    assert locked.status_code == 402

    db = SessionLocal()
    try:
        for lesson in lessons[:2]:
            detail = client.get(f"/api/lessons/{lesson['id']}", headers=headers)
            assert detail.status_code == 200, detail.text
            practice = detail.json()["practice"][0]
            exercise = db.get(Exercise, practice["id"])
            checked = client.post(f"/api/exercises/{practice['id']}/check", headers=headers, json={"answer": exercise.answer.split('|')[0]})
            assert checked.json()["correct"] is True
            exam = db.query(Exercise).filter_by(lesson_id=lesson["id"], phase="test").all()
            submitted = client.post(
                f"/api/lessons/{lesson['id']}/test",
                headers=headers,
                json={"answers": [{"id": row.id, "answer": row.answer.split('|')[0]} for row in exam]},
            )
            assert submitted.status_code == 200, submitted.text
            assert submitted.json()["passed"] is True
    finally:
        db.close()

    home = client.get("/api/dashboard", headers=headers).json()
    assert home["stats"]["lessons_done"] >= 2
    assert home["user"]["streak"] == 1
    assert home["daily_task"]["completed"] is True

    assert client.get("/api/listening?lang=en", headers=headers).status_code == 402
    words = client.get("/api/vocabulary?lang=en&tab=new", headers=headers)
    assert words.status_code == 200 and words.json()
    word_id = words.json()[0]["id"]
    assert client.post(f"/api/vocabulary/{word_id}/favorite", headers=headers).json()["favorite"] is True
    reviewed = client.post(f"/api/vocabulary/{word_id}/review", headers=headers, json={"quality": 4})
    assert reviewed.status_code == 200

    db = SessionLocal()
    try:
        english = db.query(Language).filter_by(code="en").one()
        final_id = db.query(Test).filter_by(language_id=english.id, kind="level_final", level="A1").one().id
    finally:
        db.close()

    started = client.post(f"/api/tests/{final_id}/start", headers=headers)
    assert started.status_code == 200, started.text
    db = SessionLocal()
    try:
        answers = []
        for item in started.json()["questions"]:
            question = db.get(Question, item["id"])
            answers.append({"id": question.id, "answer": question.answer.split("|")[0]})
    finally:
        db.close()
    result = client.post(f"/api/tests/attempts/{started.json()['attempt_id']}/submit", headers=headers, json={"answers": answers})
    assert result.status_code == 200, result.text
    assert result.json()["score"] == 100
    certificate = client.post("/api/certificates", headers=headers, json={"language": "en", "level": "A1"})
    assert certificate.status_code == 200, certificate.text
    assert certificate.json()["kind"] == "internal"
    pdf = client.get(f"/api/certificates/{certificate.json()['id']}/pdf", headers=headers)
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF")
    public = client.get(f"/api/public/verify/{certificate.json()['number']}")
    assert public.status_code == 200
    assert "IELTS" not in public.json()["student_name"]

    invoice = client.post("/api/billing/invoice", headers=headers, json={"plan": "pro", "period": "week"})
    assert invoice.status_code == 200
    paid = client.post(
        "/api/payments/telegram",
        headers={"X-Bot-Secret": "bot-secret"},
        json={
            "telegram_payment_charge_id": "charge-1",
            "invoice_payload": invoice.json()["payload"],
            "total_amount": invoice.json()["amount"],
            "currency": "XTR",
        },
    )
    assert paid.status_code == 200, paid.text
    assert client.get("/api/listening?lang=en", headers=headers).status_code == 200
    assert client.post("/api/ai/chat", headers=headers, json={"language": "en", "level": "A1", "messages": [{"role": "user", "content": "What is am?"}]}).status_code == 402

    raw = json.dumps({"order_id": "order-1", "user_id": home["user"]["id"], "plan": "pro", "period": "month", "amount": 70, "currency": "TJS", "status": "paid"}).encode()
    bad = client.post("/api/payments/webhook", content=raw, headers={"X-Signature": "nope"})
    assert bad.status_code == 400
    signature = hmac.new(b"pay-secret", raw, hashlib.sha256).hexdigest()
    good = client.post("/api/payments/webhook", content=raw, headers={"X-Signature": signature, "Content-Type": "application/json"})
    assert good.status_code == 200, good.text

    admin = token(900001)
    granted = client.post(f"/api/admin/users/{home['user']['id']}/subscription", headers=admin, json={"plan": "premium", "period": "month"})
    assert granted.status_code == 200, granted.text
    ai = client.post("/api/ai/chat", headers=headers, json={"language": "en", "level": "A1", "messages": [{"role": "user", "content": "Explain am and is."}]})
    assert ai.status_code == 503
    created = client.post(
        "/api/admin/vocabulary",
        headers=admin,
        json={"language_code": "en", "word": "notebook", "translation_tg": "дафтар", "translation_ru": "тетрадь", "cefr": "A1", "example": "This is my notebook.", "example_tg": "Ин дафтари ман аст."},
    )
    assert created.status_code == 200
    stats = client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 403
    assert client.get("/api/admin/stats", headers=admin).status_code == 200
