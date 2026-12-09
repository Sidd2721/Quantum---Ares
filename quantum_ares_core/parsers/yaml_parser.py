import yaml
from quantum_ares_core.graph.models import InfraGraph


def parse(filepath: str) -> InfraGraph:
    """Parse a canonical InfraGraph YAML file using yaml.safe_load."""
    with open(filepath, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    if not isinstance(data, dict):
        raise ValueError("Invalid YAML infrastructure graph: expected a mapping")
    return InfraGraph(**data)
