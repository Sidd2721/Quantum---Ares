"""Bounded background validation jobs for the public v1 scan contract."""

from __future__ import annotations

import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from quantum_ares_core.pipeline.runner import run_pipeline

from saas_platform.backend.db import database
from saas_platform.backend.db.repository import Repository


MAX_NODES = int(os.getenv("MAX_GRAPH_NODES", "1000"))
MAX_EDGES = int(os.getenv("MAX_GRAPH_EDGES", "5000"))
SCAN_TIMEOUT_SECONDS = int(os.getenv("SCAN_TIMEOUT_SECONDS", "300"))
_executor = ThreadPoolExecutor(max_workers=max(1, int(os.getenv("SCAN_WORKERS", "2"))), thread_name_prefix="qares-scan")
_pipeline_executor = ThreadPoolExecutor(max_workers=max(1, int(os.getenv("SCAN_PIPELINE_WORKERS", "2"))), thread_name_prefix="qares-pipeline")


def _safe_json(value: Any) -> Any:
    return json.loads(json.dumps(value, default=str))


def _graph_json(graph: Any) -> dict:
    return {
        "nodes": [{key: _safe_json(value) for key, value in data.items()} | {"id": node_id} for node_id, data in graph.nodes(data=True)],
        "edges": [{key: _safe_json(value) for key, value in data.items()} | {"source_id": source, "target_id": target} for source, target, data in graph.edges(data=True)],
    }


def submit_validation(session_id: str, org_id: str, actor_id: str, name: str, path: str, delete_after: bool = False) -> None:
    """Queue a validation without blocking the HTTP response."""

    _executor.submit(_run_validation, session_id, org_id, actor_id, name, path, delete_after)


def _run_validation(session_id: str, org_id: str, actor_id: str, name: str, path: str, delete_after: bool) -> None:
    started = time.monotonic()
    db = database.SessionLocal()
    try:
        repo = Repository(db)
        if repo.mark_session_running(org_id, session_id, stage="parse", progress=5) is None:
            return
        repo.update_session_stage(org_id, session_id, stage="graph", progress=15)
        result = _pipeline_executor.submit(run_pipeline, path).result(timeout=SCAN_TIMEOUT_SECONDS)
        repo.update_session_stage(org_id, session_id, stage="scoring", progress=85)
        graph_json = _graph_json(result["graph"])
        if len(graph_json.get("nodes", [])) > MAX_NODES:
            raise ValueError(f"Graph exceeds the {MAX_NODES}-node limit")
        if len(graph_json.get("edges", [])) > MAX_EDGES:
            raise ValueError(f"Graph exceeds the {MAX_EDGES}-edge limit")
        elapsed_ms = int((time.monotonic() - started) * 1000)
        if elapsed_ms > SCAN_TIMEOUT_SECONDS * 1000:
            raise TimeoutError(f"Scan exceeded SCAN_TIMEOUT_SECONDS={SCAN_TIMEOUT_SECONDS}")
        repo.complete_pending_session(org_id, session_id, graph_json, result, elapsed_ms)
    except Exception as exc:
        Repository(db).fail_session(org_id, session_id, str(exc))
    finally:
        db.close()
        if delete_after:
            try:
                Path(path).unlink(missing_ok=True)
            except OSError:
                pass
