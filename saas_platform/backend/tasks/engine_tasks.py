"""Synchronous task helpers used by local callers.

The deployed path uses FastAPI background work for large graphs; this module
keeps a small import-safe compatibility surface without requiring Redis/Celery.
"""

from typing import Any

from quantum_ares_core.graph.models import InfraGraph
from quantum_ares_core.pipeline.runner import run_graph_pipeline


def run_graph_engine(session_id: str, infra_json: dict[str, Any]) -> dict[str, Any]:
    result = run_graph_pipeline(InfraGraph.model_validate(infra_json))
    return {"session_id": session_id, "status": "complete", "node_count": result["graph"].number_of_nodes(), "scores": result["scores"]}


def finalize_session(results: dict[str, Any], session_id: str) -> dict[str, Any]:
    return {"session_id": session_id, "security_index": results.get("scores", {}).get("security_index", 0.0)}


def dispatch_validation(session_id: str, infra_json: dict[str, Any]) -> dict[str, Any]:
    return finalize_session(run_graph_engine(session_id, infra_json), session_id)
