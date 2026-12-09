"""Prove the golden tests catch three representative engine regressions."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


MUTATIONS = (
    (
        "ZT rule id",
        Path("quantum_ares_core/rules/zt-rules-v1.0.json"),
        '"rule_id": "ZT-001"',
        '"rule_id": "ZT-001-MUTATED"',
    ),
    (
        "scoring weight",
        Path("quantum_ares_core/engines/scoring.py"),
        '"zero_trust": 0.35',
        '"zero_trust": 0.34',
    ),
    (
        "attack-path condition",
        Path("quantum_ares_core/engines/attack_path.py"),
        "if risk > 15:",
        "if risk > 150:",
    ),
)


def main() -> int:
    failures: list[str] = []
    with tempfile.TemporaryDirectory(prefix="quantum-ares-mutation-") as temp:
        copy_root = Path(temp) / "repo"
        shutil.copytree(
            ROOT,
            copy_root,
            ignore=shutil.ignore_patterns(".git", ".venv", ".venv*", "node_modules", "dist", "__pycache__", ".pytest_cache"),
        )
        for name, relative_path, old, new in MUTATIONS:
            target = copy_root / relative_path
            original = target.read_text(encoding="utf-8")
            if original.count(old) != 1:
                failures.append(f"{name}: expected one mutation target, found {original.count(old)}")
                continue
            target.write_text(original.replace(old, new), encoding="utf-8")
            result = subprocess.run(
                [sys.executable, "-m", "pytest", "-q"],
                cwd=copy_root,
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                timeout=120,
                check=False,
            )
            caught = result.returncode != 0
            print(f"{name}: {'CAUGHT' if caught else 'NOT CAUGHT'}")
            if not caught:
                failures.append(f"{name}: pytest unexpectedly passed")
            print((result.stdout or "").strip()[-800:])
            target.write_text(original, encoding="utf-8")

    if failures:
        print("MUTATION_CHECK_FAIL")
        for failure in failures:
            print(failure)
        return 1
    print("MUTATION_CHECK_PASS: 3/3 regressions caught")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
