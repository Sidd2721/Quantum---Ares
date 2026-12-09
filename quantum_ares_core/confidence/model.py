from typing import Any, Dict, Union
import networkx as nx
from quantum_ares_core.graph.models import InfraGraph


PARSER_TIER_SCORES: Dict[str, float] = {
    "json": 100.0,
    "graph": 100.0,
    "in_memory": 100.0,
    "yaml": 95.0,
    "yml": 95.0,
    "terraform": 85.0,
    "tf": 85.0,
}

_DEFAULT_TIER_SCORE = 60.0
_CORE_NODE_FIELDS = ("type", "zone", "encryption_type", "data_sensitivity")


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, float(value)))


class ConfidenceModel:
    """Deterministic confidence scorer based on parser tier and graph completeness."""

    def score(
        self,
        graph: Union[nx.DiGraph, InfraGraph],
        parser_tier: str = "json",
    ) -> Dict[str, Any]:
        tier_key = (parser_tier or "unknown").lower().lstrip(".")
        tier_score = PARSER_TIER_SCORES.get(tier_key, _DEFAULT_TIER_SCORE)

        if isinstance(graph, InfraGraph):
            nodes_data = [n.model_dump() for n in graph.nodes]
            num_nodes = len(nodes_data)
            num_edges = len(graph.edges)
            connected_ids = set()
            for e in graph.edges:
                connected_ids.add(e.source_id)
                connected_ids.add(e.target_id)
            connected_count = len(connected_ids)
        else:
            nodes_data = [data for _, data in graph.nodes(data=True)]
            num_nodes = graph.number_of_nodes()
            num_edges = graph.number_of_edges()
            connected_count = sum(1 for n in graph.nodes() if graph.degree(n) > 0)

        if num_nodes == 0:
            completeness_score = 0.0
        else:
            core_ratios = []
            enriched_count = 0
            for data in nodes_data:
                present = sum(1 for f in _CORE_NODE_FIELDS if data.get(f))
                core_ratios.append(present / len(_CORE_NODE_FIELDS))
                if data.get("iam_roles") or data.get("ports") or data.get("container_image"):
                    enriched_count += 1

            core_score = (sum(core_ratios) / num_nodes) * 100.0
            if num_nodes == 1:
                connectivity_score = 100.0
            else:
                connectivity_score = (connected_count / num_nodes) * 100.0 if num_edges > 0 else 0.0
            enrichment_score = (enriched_count / num_nodes) * 100.0

            completeness_score = _clamp(
                0.50 * core_score + 0.30 * connectivity_score + 0.20 * enrichment_score
            )

        overall = round(_clamp(0.40 * tier_score + 0.60 * completeness_score), 1)

        level = "LOW"
        if overall >= 80.0:
            level = "HIGH"
        elif overall >= 50.0:
            level = "MEDIUM"

        return {
            "score": overall,
            "level": level,
            "parser_tier": tier_key,
            "parser_tier_score": round(tier_score, 1),
            "completeness_score": round(completeness_score, 1),
            "node_count": num_nodes,
            "edge_count": num_edges,
        }
