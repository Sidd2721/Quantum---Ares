import json
import pytest
from quantum_ares_core.pipeline.runner import run_pipeline

GOLDEN_CASES = [
    ("docs/examples/bank.json", "fw-ext", "db-prod", 50.0, 62.0, 2),
    ("docs/examples/bank.yaml", "fw-ext", "db-prod", 50.0, 62.0, 2),
    ("docs/examples/bank.tf", "aws_security_group.fw_ext", "aws_db_instance.db_prod", 55.0, 70.0, 2),
    ("docs/examples/hospital.json", "pacs-router", "ehr-primary", 38.0, 48.0, 2),
    ("docs/examples/hospital.yaml", "pacs-router", "ehr-primary", 38.0, 48.0, 2),
    ("docs/examples/hospital.tf", "aws_security_group.pacs_public_sg", "aws_db_instance.ehr_primary", 40.0, 50.0, 2),
    ("docs/examples/government.json", "waf-entry", "data-vault", 62.0, 72.0, 2),
    ("docs/examples/government.yaml", "waf-entry", "data-vault", 62.0, 72.0, 2),
    ("docs/examples/government.tf", "aws_security_group.waf_entry", "aws_db_instance.data_vault", 62.0, 72.0, 2),
]


@pytest.mark.parametrize(
    "filepath,entry_id,target_id,si_min,si_max,min_sbom",
    GOLDEN_CASES,
)
def test_golden_fixtures(
    filepath: str,
    entry_id: str,
    target_id: str,
    si_min: float,
    si_max: float,
    min_sbom: int,
):
    result = run_pipeline(filepath)
    scores = result["scores"]
    violations = result["violations"]
    rule_ids = {v.rule_id for v in violations}

    # Tight score range
    assert si_min <= scores["security_index"] <= si_max
    # Quantum risk > 0 due to RSA/ECC/NONE nodes
    assert scores["qvi"] > 0.0
    assert "Q-VULN" in rule_ids

    # Concrete attack path from PUBLIC entry to sensitive target
    ap_violations = result["results"]["attack_path"].violations
    assert any(
        entry_id in v.affected_node_ids and target_id in v.affected_node_ids
        for v in ap_violations
    )

    # SBOM component count
    sbom = json.loads(result["results"]["supply_chain"].metadata["sbom"])
    assert len(sbom["components"]) >= min_sbom
