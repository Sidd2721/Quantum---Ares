"""Generate a small, auditable application SBOM from lock/requirement inputs."""

from __future__ import annotations

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    components: list[dict[str, str]] = []
    for line in (ROOT / "requirements.txt").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        match = re.match(r"([A-Za-z0-9_.-]+)(?:\[[^]]+\])?==(.+)", line)
        if match:
            components.append({"type": "library", "name": match.group(1), "version": match.group(2), "scope": "runtime"})
    lock = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))
    for path, item in lock.get("packages", {}).items():
        if not path.startswith("node_modules/") or not item.get("version"):
            continue
        components.append({"type": "library", "name": path.removeprefix("node_modules/"), "version": str(item["version"]), "scope": "development"})
    output = {"bomFormat": "CycloneDX", "specVersion": "1.5", "version": 1, "metadata": {"component": {"type": "application", "name": "quantum-ares", "version": "1.0.0-rc1"}}, "components": sorted(components, key=lambda item: (item["type"], item["name"]))}
    (ROOT / "docs" / "SBOM.json").write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(f"SBOM_PASS components={len(components)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
