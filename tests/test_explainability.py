from pathlib import Path

from quantum_ares_core.pipeline.runner import run_pipeline
from saas_platform.backend.api.v1 import _explain_findings


def test_all_canonical_fixture_findings_have_explainability_fields():
    fixtures = sorted(Path('docs/examples').glob('*.*'))
    fixtures = [path for path in fixtures if path.suffix in {'.json', '.yaml', '.tf'}]
    assert len(fixtures) == 9
    for fixture in fixtures:
        result = run_pipeline(str(fixture))
        findings = [finding.model_dump() | {'engine': engine_name} for engine_name, engine in result['results'].items() for finding in engine.violations]
        for finding in _explain_findings(findings, {'overall': 85}):
            assert finding['id']
            assert finding['title']
            assert finding['why_it_matters']
            assert finding['evidence']
            assert 'standard_mappings' in finding
            assert finding['recommended_fix']
            assert 'confidence' in finding
