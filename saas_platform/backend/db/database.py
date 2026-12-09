import os
from typing import Generator

from sqlalchemy import create_engine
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


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
