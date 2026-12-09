import copy
from typing import Any, Callable, Dict, Iterable, List, Tuple, TypeVar
import networkx as nx
from quantum_ares_core.graph.models import InfraGraph

GraphT = TypeVar("GraphT", InfraGraph, nx.DiGraph)


def _iter_nodes(graph: GraphT) -> Iterable[Dict[str, Any]]:
    if isinstance(graph, InfraGraph):
        for node in graph.nodes:
            yield node.__dict__
    else:
        for _, data in graph.nodes(data=True):
            yield data


def _iter_edges(graph: GraphT) -> Iterable[Tuple[str, str, Dict[str, Any]]]:
    if isinstance(graph, InfraGraph):
        for edge in graph.edges:
            yield edge.source_id, edge.target_id, edge.__dict__
    else:
        for u, v, data in graph.edges(data=True):
            yield u, v, data


def _node_map(graph: GraphT) -> Dict[str, Dict[str, Any]]:
    if isinstance(graph, InfraGraph):
        return {node.id: node.__dict__ for node in graph.nodes}
    return {node_id: data for node_id, data in graph.nodes(data=True)}


def _fix_zt_001(graph: GraphT) -> None:
    """Enforce auth_required=True on edges targeting PRIVATE databases."""
    nodes = _node_map(graph)
    for _, target_id, edge in _iter_edges(graph):
        target = nodes.get(target_id, {})
        if target.get("type") == "database" and target.get("zone") == "PRIVATE":
            edge["auth_required"] = True
            if edge.get("protocol") == "HTTP":
                edge["protocol"] = "HTTPS"


def _fix_zt_003(graph: GraphT) -> None:
    """Enable AES-256 encryption on HIGH/CRITICAL sensitivity nodes with NONE."""
    for node in _iter_nodes(graph):
        if node.get("encryption_type") == "NONE" and node.get("data_sensitivity") in (
            "HIGH",
            "CRITICAL",
        ):
            node["encryption_type"] = "AES-256"


def _fix_zt_004(graph: GraphT) -> None:
    """Require authentication on management ports (22, 3389)."""
    for _, _, edge in _iter_edges(graph):
        if edge.get("port") in (22, 3389):
            edge["auth_required"] = True


def _fix_zt_005(graph: GraphT) -> None:
    """Replace wildcard '*:*' or ':*' IAM roles with scoped least-privilege roles."""
    for node in _iter_nodes(graph):
        roles = node.get("iam_roles") or []
        if any(role == "*:*" or ":*" in role for role in roles):
            cleaned = [r for r in roles if r != "*:*" and ":*" not in r]
            if not cleaned:
                cleaned = ["scoped:least-privilege"]
            node["iam_roles"] = cleaned


def _fix_zt_006(graph: GraphT) -> None:
    """Upgrade HTTP database edges to HTTPS."""
    nodes = _node_map(graph)
    for _, target_id, edge in _iter_edges(graph):
        if nodes.get(target_id, {}).get("type") == "database" and edge.get("protocol") == "HTTP":
            edge["protocol"] = "HTTPS"


def _fix_zt_009(graph: GraphT) -> None:
    """Enforce auth_required=True on all edges targeting database nodes."""
    nodes = _node_map(graph)
    for _, target_id, edge in _iter_edges(graph):
        if nodes.get(target_id, {}).get("type") == "database":
            edge["auth_required"] = True


def _fix_zt_011(graph: GraphT) -> None:
    """Enable TLS-1.3 on API nodes lacking TLS."""
    for node in _iter_nodes(graph):
        if node.get("type") == "api" and node.get("encryption_type") not in (
            "TLS-1.3",
            "RSA-2048",
            "ECC",
        ):
            node["encryption_type"] = "TLS-1.3"


def _fix_q_crypto(graph: GraphT) -> None:
    """Migrate quantum-vulnerable algorithms (RSA, ECC, AES-128, DES, NONE) to PQC/AES-256."""
    for node in _iter_nodes(graph):
        enc = node.get("encryption_type", "NONE")
        if "RSA" in enc or "ECC" in enc:
            node["encryption_type"] = "ML-KEM-768"
        elif enc in ("AES-128", "DES", "NONE"):
            node["encryption_type"] = "AES-256"


FIX_REGISTRY: Dict[str, Dict[str, Any]] = {
    "FIX-ZT-001": {
        "fix_id": "FIX-ZT-001",
        "rule_id": "ZT-001",
        "description": "Require authentication and HTTPS on edges to PRIVATE databases",
        "apply": _fix_zt_001,
    },
    "FIX-ZT-003": {
        "fix_id": "FIX-ZT-003",
        "rule_id": "ZT-003",
        "description": "Enable AES-256 encryption on HIGH/CRITICAL sensitivity nodes",
        "apply": _fix_zt_003,
    },
    "FIX-ZT-004": {
        "fix_id": "FIX-ZT-004",
        "rule_id": "ZT-004",
        "description": "Require authentication on SSH (22) and RDP (3389) edges",
        "apply": _fix_zt_004,
    },
    "FIX-ZT-005": {
        "fix_id": "FIX-ZT-005",
        "rule_id": "ZT-005",
        "description": "Replace wildcard IAM roles with scoped least-privilege roles",
        "apply": _fix_zt_005,
    },
    "FIX-ZT-006": {
        "fix_id": "FIX-ZT-006",
        "rule_id": "ZT-006",
        "description": "Upgrade unencrypted HTTP database edges to HTTPS",
        "apply": _fix_zt_006,
    },
    "FIX-ZT-009": {
        "fix_id": "FIX-ZT-009",
        "rule_id": "ZT-009",
        "description": "Require authentication on all incoming database edges",
        "apply": _fix_zt_009,
    },
    "FIX-ZT-011": {
        "fix_id": "FIX-ZT-011",
        "rule_id": "ZT-011",
        "description": "Enable TLS-1.3 on API nodes",
        "apply": _fix_zt_011,
    },
    "FIX-Q-CRYPTO": {
        "fix_id": "FIX-Q-CRYPTO",
        "rule_id": "Q-VULN",
        "description": "Migrate quantum-vulnerable cryptography to ML-KEM-768 / AES-256",
        "apply": _fix_q_crypto,
    },
}


def list_fixes() -> List[Dict[str, str]]:
    """Return metadata for all registered auto-fixes."""
    return [
        {
            "fix_id": entry["fix_id"],
            "rule_id": entry["rule_id"],
            "description": entry["description"],
        }
        for entry in FIX_REGISTRY.values()
    ]


def get_fix(fix_id: str) -> Dict[str, Any]:
    """Retrieve a registered fix entry by ID, raising ValueError if unknown."""
    if fix_id not in FIX_REGISTRY:
        raise ValueError(f"Unknown fix ID: {fix_id}")
    return FIX_REGISTRY[fix_id]


def apply_fixes(graph: GraphT, fix_ids: Iterable[str]) -> GraphT:
    """Deep-clone the graph, apply the requested fixes in order, and return the mutated clone."""
    fix_list = list(fix_ids)
    for fix_id in fix_list:
        if fix_id not in FIX_REGISTRY:
            raise ValueError(f"Unknown fix ID: {fix_id}")

    cloned = copy.deepcopy(graph)
    for fix_id in fix_list:
        fn: Callable[[GraphT], None] = FIX_REGISTRY[fix_id]["apply"]
        fn(cloned)
    return cloned
