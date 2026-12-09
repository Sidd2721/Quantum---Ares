import json
from quantum_ares_core.graph.models import InfraGraph


def parse(filepath: str) -> InfraGraph:
    """Parse a canonical InfraGraph JSON file."""
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError("Invalid JSON infrastructure graph: expected a JSON object")
    return InfraGraph(**data)
