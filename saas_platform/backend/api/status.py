"""Canonical public scan status mapping.

The legacy API stores uppercase lifecycle values for backward compatibility.
The v1 contract exposes lowercase values from this single tested mapping.
"""

from typing import Any


STATUS_MAP = {
    "PENDING": "pending",
    "RUNNING": "running",
    "COMPLETE": "complete",
    "FAILED": "failed",
    "pending": "pending",
    "running": "running",
    "complete": "complete",
    "failed": "failed",
}


def public_status(value: Any) -> str:
    """Return the canonical v1 status, defaulting safely to failed."""

    return STATUS_MAP.get(str(value), "failed")


def legacy_status(value: Any) -> str:
    """Return the uppercase status used by the existing /api contract."""

    normalized = public_status(value)
    return normalized.upper()
