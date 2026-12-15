import os
from typing import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session, sessionmaker

from saas_platform.backend.db.models import Base


def normalize_database_url(raw_url: str | None) -> str:
    """Normalize Render/Neon URLs and keep local development SQLite-compatible."""
    url = (raw_url or "sqlite:///./quantum_ares.db").strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif url.startswith("postgresql://") and "+psycopg2" not in url:
        url = url.replace("postgresql://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql+psycopg2://") and "localhost" not in url and "127.0.0.1" not in url:
        if "sslmode=" not in url:
            url += "&sslmode=require" if "?" in url else "?sslmode=require"
    return url


def _build_engine(url: str):
    normalized = normalize_database_url(url)
    connect_args = {"check_same_thread": False} if normalized.startswith("sqlite") else {}
    return create_engine(normalized, connect_args=connect_args, pool_pre_ping=True)


DATABASE_URL = normalize_database_url(os.getenv("DATABASE_URL"))
engine = _build_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def configure_database(url: str) -> None:
    global DATABASE_URL, engine, SessionLocal
    DATABASE_URL = normalize_database_url(url)
    engine = _build_engine(DATABASE_URL)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    init_db()


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    _apply_guarded_migrations()
    _ensure_search_index()


def _apply_guarded_migrations() -> None:
    """Add only known columns when upgrading an existing local/Neon schema."""

    inspector = inspect(engine)
    columns = {item["name"] for item in inspector.get_columns("sessions")}
    additions = {
        "progress": "ALTER TABLE sessions ADD COLUMN progress INTEGER DEFAULT 0",
        "current_stage": "ALTER TABLE sessions ADD COLUMN current_stage VARCHAR",
        "error_message": "ALTER TABLE sessions ADD COLUMN error_message TEXT",
        "started_at": "ALTER TABLE sessions ADD COLUMN started_at TIMESTAMP",
    }
    user_columns = {item["name"] for item in inspector.get_columns("users")}
    with engine.begin() as connection:
        for column, statement in additions.items():
            if column not in columns:
                connection.execute(text(statement))
        if "clerk_user_id" not in user_columns:
            connection.execute(text("ALTER TABLE users ADD COLUMN clerk_user_id VARCHAR"))
        connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_clerk_user_id ON users (clerk_user_id)"))


def _ensure_search_index() -> None:
    """Create the real local FTS5 or PostgreSQL tsvector search structure."""

    dialect = engine.dialect.name
    with engine.begin() as connection:
        if dialect == "sqlite":
            connection.execute(text("CREATE VIRTUAL TABLE IF NOT EXISTS scan_search USING fts5(session_id UNINDEXED, org_id UNINDEXED, name)"))
        elif dialect == "postgresql":
            connection.execute(text("CREATE TABLE IF NOT EXISTS scan_search (session_id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36) NOT NULL, name TEXT, search_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', coalesce(name, ''))) STORED)"))
            connection.execute(text("CREATE INDEX IF NOT EXISTS ix_scan_search_vector ON scan_search USING GIN(search_vector)"))


def fts_status() -> str:
    """Probe the configured search index instead of returning a constant."""

    try:
        dialect = engine.dialect.name
        with engine.connect() as connection:
            if dialect == "sqlite":
                connection.execute(text("SELECT rowid FROM scan_search LIMIT 1"))
            elif dialect == "postgresql":
                connection.execute(text("SELECT to_tsvector('simple', 'quantum ares')"))
                connection.execute(text("SELECT indexname FROM pg_indexes WHERE indexname = 'ix_scan_search_vector'"))
            else:
                return "disabled"
        return "ok"
    except Exception:
        return "disabled"


def upsert_search_record(session_id: str, org_id: str, name: str) -> None:
    """Keep the search index synchronized with a session record."""

    try:
        with engine.begin() as connection:
            if engine.dialect.name == "sqlite":
                connection.execute(text("DELETE FROM scan_search WHERE session_id = :session_id"), {"session_id": str(session_id)})
                connection.execute(text("INSERT INTO scan_search(session_id, org_id, name) VALUES (:session_id, :org_id, :name)"), {"session_id": str(session_id), "org_id": str(org_id), "name": name or ""})
            elif engine.dialect.name == "postgresql":
                connection.execute(text("INSERT INTO scan_search(session_id, org_id, name) VALUES (:session_id, :org_id, :name) ON CONFLICT (session_id) DO UPDATE SET org_id = EXCLUDED.org_id, name = EXCLUDED.name"), {"session_id": str(session_id), "org_id": str(org_id), "name": name or ""})
    except Exception:
        # Search is an enhancement; a failed index update must not corrupt a scan.
        pass


def remove_search_record(session_id: str) -> None:
    """Remove a deleted scan from the tenant search index."""

    try:
        with engine.begin() as connection:
            connection.execute(text("DELETE FROM scan_search WHERE session_id = :session_id"), {"session_id": str(session_id)})
    except Exception:
        pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
