"""Bounded, non-logging guards for hostile infrastructure uploads."""

from __future__ import annotations

import re
from pathlib import Path


SECRET_PATTERNS = (
    ("private_key", re.compile(r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----")),
    ("aws_access_key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("secret_literal", re.compile(r"(?i)['\"]?\b(?:password|passwd|secret|token|api[_-]?key)\b['\"]?\s*[:=]\s*['\"](?!\$\{|\{\{)[^'\"]{8,}['\"]")),
)


def sensitive_markers(content: bytes) -> list[str]:
    """Return marker names only; never return matched values."""

    text = content.decode("utf-8", errors="ignore")
    return [name for name, pattern in SECRET_PATTERNS if pattern.search(text)]


def safe_upload_name(name: str | None, fallback: str = "infrastructure") -> str:
    """Strip path/control characters before a filename becomes scan metadata."""

    value = Path(name or fallback).name
    value = re.sub(r"[^A-Za-z0-9._-]+", "_", value).strip("._")
    return value[:160] or fallback


def structural_issue(content: bytes, max_lines: int = 100_000) -> str | None:
    """Reject pathological line counts before a parser receives the upload."""

    if content.count(b"\n") > max_lines:
        return "Upload contains too many lines for the bounded parser"
    return None
