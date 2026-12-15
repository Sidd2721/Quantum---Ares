import os
import json
import logging
from functools import lru_cache
import networkx as nx
from typing import Dict, Any, List
from quantum_ares_core.graph.models import InfraGraph
from quantum_ares_core.parsers import json_parser, yaml_parser, terraform_parser

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _load_nvd_indexed(path: str) -> tuple[list[dict[str, Any]], Dict[str, List[dict[str, Any]]]]:
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return [], {}
    by_component: Dict[str, List[dict[str, Any]]] = {}
    for item in data:
        by_component.setdefault(item["component"], []).append(item)
    return data, by_component


class GraphEngine:
    def __init__(self):
        path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "nvd_snapshot.json"))
        self.nvd_data, self._nvd_by_component = _load_nvd_indexed(path)

    def parse_file(self, filepath: str) -> nx.DiGraph:
        ext = os.path.splitext(filepath)[1].lower()
        
        if ext == '.json':
            infra = json_parser.parse(filepath)
        elif ext in ['.yaml', '.yml']:
            infra = yaml_parser.parse(filepath)
        elif ext == '.tf':
            infra = terraform_parser.parse(filepath)
        else:
            raise ValueError(f"Unsupported file extension: {ext}")
            
        return self.build_graph(infra)

    def build_graph(self, infra: InfraGraph) -> nx.DiGraph:
        G = nx.DiGraph()
        
        # Add Nodes
        for node in infra.nodes:
            # Enrich with NVD data
            cvss = 0.0
            if node.container_image:
                parts = node.container_image.split(':')
                name = parts[0]
                version = parts[1] if len(parts) > 1 else ""
                
                scores = [item['cvss_score'] for item in self._nvd_by_component.get(name, ())
                         if not version or item['version'] == version]
                if scores:
                    cvss = max(scores)
            
            node.cvss_live = cvss
            
            G.add_node(node.id, **node.model_dump())
            
        # Add Edges
        for edge in infra.edges:
            G.add_edge(edge.source_id, edge.target_id, **edge.model_dump())
            
        if G.number_of_nodes() > 5000:
            logger.warning("Node count > 5000. Flagging for Neo4j routing.")
            
        return G
