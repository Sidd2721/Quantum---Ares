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

PIPELINE_STAGES = (
    "parse",
    "graph",
    "zero-trust",
    "quantum",
    "attack-path",
    "supply-chain",
    "compliance",
    "scoring",
)


def public_status(value: Any) -> str:
    """Return the canonical v1 status, defaulting safely to failed."""

    return STATUS_MAP.get(str(value), "failed")


def legacy_status(value: Any) -> str:
    """Return the uppercase status used by the existing /api contract."""

    normalized = public_status(value)
    return normalized.upper()


def stage_payload(status: Any, current_stage: Any, percent: Any) -> dict:
    """Build additive, truthful stage data from persisted worker checkpoints."""

    lifecycle = public_status(status)
    current = str(current_stage or "queued").lower()
    if lifecycle == "complete":
        current = "scoring"
    elif lifecycle == "failed":
        current = current if current in PIPELINE_STAGES else "parse"
    elif current not in PIPELINE_STAGES:
        current = "parse"
    current_index = PIPELINE_STAGES.index(current) if current in PIPELINE_STAGES else 0
    stages = []
    for index, name in enumerate(PIPELINE_STAGES):
        if lifecycle == "complete" or (lifecycle != "failed" and index < current_index):
            state = "complete"
        elif lifecycle == "failed" and index == current_index:
            state = "failed"
        elif lifecycle == "running" and index == current_index:
            state = "running"
        else:
            state = "pending"
        stages.append({"name": name, "state": state})
    return {"stage": current, "stages": stages, "percent": max(0, min(100, int(percent or 0)))}
