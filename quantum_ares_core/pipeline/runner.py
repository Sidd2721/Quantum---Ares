import os
from typing import Any, Dict
import networkx as nx

from quantum_ares_core.compliance.mapper import ComplianceEngine
from quantum_ares_core.confidence.model import ConfidenceModel
from quantum_ares_core.engines.attack_path import AttackPathEngine
from quantum_ares_core.engines.quantum import QuantumEngine
from quantum_ares_core.engines.scoring import ScoringEngine
from quantum_ares_core.engines.supply_chain import SupplyChainEngine
from quantum_ares_core.engines.zero_trust import ZeroTrustEngine
from quantum_ares_core.graph.engine import GraphEngine
from quantum_ares_core.graph.models import InfraGraph


def _execute_engines(G: nx.DiGraph, parser_tier: str) -> Dict[str, Any]:
    """Run all validation engines, scoring, and confidence evaluation on a built graph."""
    zt_res = ZeroTrustEngine().validate(G)
    qn_res = QuantumEngine().validate(G)
    ap_res = AttackPathEngine().validate(G)
    sc_res = SupplyChainEngine().validate(G)

    all_violations = (
        zt_res.violations + qn_res.violations + ap_res.violations + sc_res.violations
    )
    ce_res = ComplianceEngine().validate(all_violations)
    final_scores = ScoringEngine().compute(zt_res, qn_res, ap_res, sc_res, ce_res)
    confidence = ConfidenceModel().score(G, parser_tier=parser_tier)

    return {
        "graph": G,
        "scores": final_scores,
        "confidence": confidence,
        "violations": all_violations,
        "results": {
            "zero_trust": zt_res,
            "quantum": qn_res,
            "attack_path": ap_res,
            "supply_chain": sc_res,
            "compliance": ce_res,
        },
    }


def run_graph_pipeline(
    infra_graph: InfraGraph, parser_tier: str = "graph"
) -> Dict[str, Any]:
    """Execute the full validation pipeline starting from an InfraGraph model."""
    G = GraphEngine().build_graph(infra_graph)
    return _execute_engines(G, parser_tier=parser_tier)


def run_pipeline(filepath: str) -> Dict[str, Any]:
    """Parse an infrastructure file and execute the full validation pipeline."""
    ext = os.path.splitext(filepath)[1].lower().lstrip(".") or "unknown"
    G = GraphEngine().parse_file(filepath)
    return _execute_engines(G, parser_tier=ext)
