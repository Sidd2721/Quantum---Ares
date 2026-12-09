from typing import Dict, Any
from quantum_ares_core.graph.models import EngineResult


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, float(value)))


class ScoringEngine:
    """Computes the deterministic, clamped Security Index (SI) from engine results.

    Semantics:
    - All component scores (ZT, AP, SC, CO) and Security Index (SI) are in [0, 100], higher = safer.
    - Quantum Vulnerability Index (QVI) is in [0, 100], higher = worse (more vulnerable).
    - SI = 0.35 * ZT + 0.20 * (100 - QVI) + 0.25 * AP + 0.10 * SC + 0.10 * CO
    """

    WEIGHTS: Dict[str, float] = {
        "zero_trust": 0.35,
        "quantum": 0.20,
        "attack_path": 0.25,
        "supply_chain": 0.10,
        "compliance": 0.10,
    }

    def compute(
        self,
        zt: EngineResult,
        quantum: EngineResult,
        ap: EngineResult,
        sc: EngineResult,
        compliance: EngineResult,
    ) -> Dict[str, Any]:
        zt_score = _clamp(zt.score)
        qvi = _clamp(quantum.metadata.get("aggregate_qvi", 0.0))
        ap_score = _clamp(ap.score)
        sc_score = _clamp(sc.score)
        co_score = _clamp(compliance.score)

        raw_si = (
            zt_score * self.WEIGHTS["zero_trust"]
            + (100.0 - qvi) * self.WEIGHTS["quantum"]
            + ap_score * self.WEIGHTS["attack_path"]
            + sc_score * self.WEIGHTS["supply_chain"]
            + co_score * self.WEIGHTS["compliance"]
        )
        security_index = round(_clamp(raw_si), 1)

        color = "red"
        if security_index >= 80.0:
            color = "green"
        elif security_index >= 60.0:
            color = "yellow"
        elif security_index >= 40.0:
            color = "orange"

        return {
            "security_index": security_index,
            "zt_score": round(zt_score, 1),
            "qvi": round(qvi, 1),
            "attack_path_score": round(ap_score, 1),
            "supply_chain_score": round(sc_score, 1),
            "compliance_score": round(co_score, 1),
            "color": color,
        }
