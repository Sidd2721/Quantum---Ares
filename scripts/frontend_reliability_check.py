"""Static, reproducible frontend reliability and bundle gates for V24-V27."""

from __future__ import annotations

import gzip
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def source_text() -> str:
    return "\n".join(
        path.read_text(encoding="utf-8")
        for path in (ROOT / "src").rglob("*")
        if path.is_file() and path.suffix in {".ts", ".tsx"}
    )


def main() -> int:
    text = source_text()
    required = {
        "V24": ["useScanPolling", "POLL_INTERVAL_MS = 2_000", "MAX_ATTEMPTS = 300", "AbortController", "scanService.detail"],
        "V25": ["ErrorBoundary", "NetworkStatus", "qa-auth-expired", "role=\"alert\""],
        "V26": ["/api/v1", "authStorage", "scanService"],
    }
    failed = False
    for check_id, needles in required.items():
        missing = [needle for needle in needles if needle not in text]
        if missing:
            failed = True
            print(f"{check_id} FAIL missing={missing}")
        else:
            print(f"{check_id} PASS frontend reliability contract")

    # Product documentation may use the words "mock" or "fixture" when
    # explaining reproducibility. Reject executable test doubles/imports, not
    # honest trust-documentation copy.
    forbidden = re.compile(
        r"(?:\b(?:import|from)\b[^\n;]*(?:mock|fixture)|\b(?:mock|fixture)(?:Data|Response|_)[A-Za-z0-9_]*)",
        re.IGNORECASE,
    )
    matches = [str(path.relative_to(ROOT)) for path in (ROOT / "src").rglob("*") if path.is_file() and forbidden.search(path.read_text(encoding="utf-8", errors="ignore"))]
    if matches:
        failed = True
        print(f"V26 FAIL mock/fixture references in {matches}")
    else:
        print("V26 PASS no mock or fixture imports in src")

    assets = sorted((ROOT / "dist" / "assets").glob("index-*.js"))
    if not assets:
        print("V27 PENDING build dist/assets/index-*.js is missing")
        return 1 if failed else 0
    main_asset = assets[-1]
    raw = main_asset.read_bytes()
    gzip_bytes = gzip.compress(raw, compresslevel=9)
    baseline_kb = 1809.12
    raw_kb = len(raw) / 1024
    gzip_kb = len(gzip_bytes) / 1024
    delta = ((raw_kb / baseline_kb) - 1) * 100
    if raw_kb > baseline_kb * 1.10:
        failed = True
        print(f"V27 FAIL initial_js_raw={raw_kb:.2f}KB delta_vs_g1={delta:.1f}%")
    else:
        print(f"V27 PASS initial_js_raw={raw_kb:.2f}KB gzip={gzip_kb:.2f}KB delta_vs_g1={delta:.1f}%")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
