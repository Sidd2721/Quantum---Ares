import json
import pytest
from quantum_ares_core.autofix.engine import apply_fixes, get_fix, list_fixes
from quantum_ares_core.compliance.mapper import ComplianceEngine
from quantum_ares_core.confidence.model import ConfidenceModel
from quantum_ares_core.engines.attack_path import AttackPathEngine
from quantum_ares_core.engines.quantum import QuantumEngine
from quantum_ares_core.engines.scoring import ScoringEngine
from quantum_ares_core.engines.supply_chain import SupplyChainEngine
from quantum_ares_core.engines.zero_trust import ZeroTrustEngine, safe_eval_rule
from quantum_ares_core.graph.engine import GraphEngine
from quantum_ares_core.graph.models import EngineResult, InfraEdge, InfraGraph, InfraNode
from quantum_ares_core.pipeline.runner import run_graph_pipeline


def _sample_vulnerable_graph() -> InfraGraph:
    return InfraGraph(
        nodes=[
            InfraNode(
                id="pub-gw",
                name="Public Gateway",
                type="load_balancer",
                zone="PUBLIC",
                encryption_type="TLS-1.3",
                data_sensitivity="LOW",
                ports=[443],
            ),
            InfraNode(
                id="api-1",
                name="Core API",
                type="api",
                zone="DMZ",
                encryption_type="RSA-2048",
                data_sensitivity="HIGH",
                iam_roles=["*:*"],
                container_image="nginx:1.20.1",
                retention_years=5,
            ),
            InfraNode(
                id="db-1",
                name="Primary DB",
                type="database",
                zone="PRIVATE",
                encryption_type="NONE",
                data_sensitivity="CRITICAL",
                retention_years=10,
            ),
        ],
        edges=[
            InfraEdge(
                source_id="pub-gw",
                target_id="api-1",
                protocol="HTTPS",
                port=443,
                auth_required=False,
                trust_level="UNTRUSTED",
            ),
            InfraEdge(
                source_id="api-1",
                target_id="db-1",
                protocol="HTTP",
                port=5432,
                auth_required=False,
                trust_level="LOW",
            ),
            InfraEdge(
                source_id="pub-gw",
                target_id="db-1",
                protocol="SSH",
                port=22,
                auth_required=False,
                trust_level="UNTRUSTED",
            ),
        ],
    )


def test_zero_trust_detects_violations_and_scores():
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    res = ZeroTrustEngine().validate(G)
    rule_ids = {v.rule_id for v in res.violations}
    assert "ZT-001" in rule_ids
    assert "ZT-003" in rule_ids
    assert "ZT-004" in rule_ids
    assert "ZT-005" in rule_ids
    assert "ZT-006" in rule_ids
    assert 0.0 <= res.score < 100.0


@pytest.mark.parametrize(
    "malicious_expr",
    [
        "__import__('os').system('echo pwned')",
        "open('/etc/passwd').read()",
        "G.__class__.__mro__",
        "[n for n in G.nodes() if __import__('sys')]",
        "(lambda x: x)(1)",
        "len(*[G.nodes()])",
    ],
)
def test_zero_trust_rejects_malicious_expressions(malicious_expr: str):
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    with pytest.raises(ValueError):
        safe_eval_rule(malicious_expr, G)
    with pytest.raises(ValueError):
        ZeroTrustEngine().evaluate_check(malicious_expr, G)


def test_quantum_engine_qvi_and_safe_crypto():
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    res = QuantumEngine().validate(G)
    assert res.metadata["aggregate_qvi"] > 50.0
    assert any(v.rule_id == "Q-VULN" for v in res.violations)

    safe_graph = InfraGraph(
        nodes=[
            InfraNode(
                id="safe-db",
                name="Safe DB",
                type="database",
                zone="PRIVATE",
                encryption_type="ML-KEM-768",
                data_sensitivity="CRITICAL",
            )
        ],
        edges=[],
    )
    safe_res = QuantumEngine().validate(GraphEngine().build_graph(safe_graph))
    assert safe_res.metadata["aggregate_qvi"] == 0.0
    assert safe_res.score == 100.0
    assert safe_res.violations == []


def test_attack_path_engine_finds_public_to_critical_path():
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    res = AttackPathEngine().validate(G)
    assert len(res.violations) >= 1
    assert any("pub-gw" in v.affected_node_ids and "db-1" in v.affected_node_ids for v in res.violations)
    assert len(res.metadata["attack_path_edges"]) >= 1
    assert 0.0 <= res.score < 100.0


def test_supply_chain_engine_sbom_and_cves():
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    res = SupplyChainEngine().validate(G)
    sbom = json.loads(res.metadata["sbom"])
    assert sbom["bomFormat"] == "CycloneDX"
    assert sbom["specVersion"] == "1.5"
    assert len(sbom["components"]) == 1
    assert sbom["components"][0]["name"] == "nginx"
    assert res.score <= 100.0


def test_compliance_engine_maps_clauses():
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    zt_res = ZeroTrustEngine().validate(G)
    ce_res = ComplianceEngine().validate(zt_res.violations)
    assert 0.0 <= ce_res.score <= 100.0
    assert "nist_percent" in ce_res.metadata
    assert "dpdp_percent" in ce_res.metadata
    assert "rbi_percent" in ce_res.metadata


def test_scoring_engine_hand_computed_and_clamping():
    zt = EngineResult(engine_name="zero_trust", score=80.0, violations=[])
    qn = EngineResult(engine_name="quantum", score=40.0, violations=[], metadata={"aggregate_qvi": 60.0})
    ap = EngineResult(engine_name="attack_path", score=70.0, violations=[])
    sc = EngineResult(engine_name="supply_chain", score=90.0, violations=[])
    co = EngineResult(engine_name="compliance", score=50.0, violations=[])

    # 0.35*80 + 0.20*(100-60) + 0.25*70 + 0.10*90 + 0.10*50
    # = 28.0 + 8.0 + 17.5 + 9.0 + 5.0 = 67.5
    out = ScoringEngine().compute(zt, qn, ap, sc, co)
    assert out["security_index"] == 67.5
    assert out["color"] == "yellow"

    # Clamping bounds check
    zt_over = EngineResult(engine_name="zero_trust", score=150.0, violations=[])
    qn_neg = EngineResult(engine_name="quantum", score=100.0, violations=[], metadata={"aggregate_qvi": -20.0})
    ap_over = EngineResult(engine_name="attack_path", score=120.0, violations=[])
    sc_over = EngineResult(engine_name="supply_chain", score=120.0, violations=[])
    co_over = EngineResult(engine_name="compliance", score=120.0, violations=[])
    clamped = ScoringEngine().compute(zt_over, qn_neg, ap_over, sc_over, co_over)
    assert clamped["security_index"] == 100.0
    assert clamped["color"] == "green"


def test_confidence_model_tiers_and_completeness():
    infra = _sample_vulnerable_graph()
    c_json = ConfidenceModel().score(infra, parser_tier="json")
    c_tf = ConfidenceModel().score(infra, parser_tier="tf")
    assert c_json["score"] > c_tf["score"]
    assert c_json["level"] == "HIGH"

    empty = ConfidenceModel().score(InfraGraph(nodes=[], edges=[]), parser_tier="unknown")
    assert empty["completeness_score"] == 0.0
    assert empty["level"] == "LOW"


def test_autofix_registry_deep_clone_and_improvement():
    fixes = list_fixes()
    fix_ids = [f["fix_id"] for f in fixes]
    assert "FIX-ZT-001" in fix_ids
    assert "FIX-Q-CRYPTO" in fix_ids
    assert get_fix("FIX-ZT-001")["rule_id"] == "ZT-001"

    with pytest.raises(ValueError):
        get_fix("FIX-DOES-NOT-EXIST")

    original = _sample_vulnerable_graph()
    before = run_graph_pipeline(original)

    with pytest.raises(ValueError):
        apply_fixes(original, ["FIX-UNKNOWN"])

    fixed = apply_fixes(original, ["FIX-ZT-001", "FIX-ZT-003", "FIX-ZT-004", "FIX-ZT-005", "FIX-Q-CRYPTO"])
    # Original must remain unmutated
    assert original.nodes[2].encryption_type == "NONE"
    assert fixed.nodes[2].encryption_type == "AES-256"

    after = run_graph_pipeline(fixed)
    assert after["scores"]["security_index"] > before["scores"]["security_index"]
    assert after["scores"]["qvi"] < before["scores"]["qvi"]


def test_pipeline_empty_graph_and_deterministic_repeat():
    empty = run_graph_pipeline(InfraGraph(nodes=[], edges=[]))
    assert empty["violations"] == []
    assert empty["scores"]["security_index"] == 100.0

    sample = _sample_vulnerable_graph()
    first = run_graph_pipeline(sample)
    second = run_graph_pipeline(sample)
    assert first["scores"] == second["scores"]
    assert [v.rule_id for v in first["violations"]] == [v.rule_id for v in second["violations"]]


@pytest.mark.parametrize(
    "bad_expr",
    [
        "",
        "   ",
        "1 +",
        "G.add_node('x')",
        "G.nodes._nodes",
        "[n for n in G.nodes if G.nodes[n].pop('type', None)]",
        "unknown_var",
    ],
)
def test_safe_rule_evaluator_edge_cases(bad_expr: str):
    G = GraphEngine().build_graph(_sample_vulnerable_graph())
    with pytest.raises(ValueError):
        safe_eval_rule(bad_expr, G)
