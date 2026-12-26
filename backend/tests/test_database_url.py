from app.config import normalize_database_url


def test_neon_url_uses_psycopg_driver():
    raw = "postgresql://mlm:secret@ep-demo-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require"
    assert normalize_database_url(raw).startswith("postgresql+psycopg://")
    assert "sslmode=require" in normalize_database_url(raw)


def test_legacy_postgres_scheme():
    raw = "postgres://mlm:secret@localhost:5432/mlm"
    assert normalize_database_url(raw) == "postgresql+psycopg://mlm:secret@localhost:5432/mlm"


def test_sqlite_url_unchanged():
    raw = "sqlite:///./backend/mlm.db"
    assert normalize_database_url(raw) == raw
