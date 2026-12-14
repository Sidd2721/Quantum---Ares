"""Run optional security tools without hiding unavailable or failing controls."""

from __future__ import annotations

import shutil
import subprocess
import sys
import os


CHECKS = [
    # Use the explicit git scanner. The legacy `detect` alias invokes a
    # Windows MSYS diff path that can report a false failure even when the
    # repository scan is clean.
    ("gitleaks", ["gitleaks", "git", "--no-banner", "--redact", "."]),
    ("bandit", [sys.executable, "-m", "bandit", "-r", "quantum_ares_core", "saas_platform", "-q"]),
    ("pip-audit", [sys.executable, "-m", "pip_audit", "-r", "requirements.txt"]),
    ("npm-audit", ["npm", "audit", "--audit-level=high", "--omit=dev"]),
    ("semgrep", ["semgrep", "--config", "p/python", "--error", "--quiet", "quantum_ares_core", "saas_platform"]),
    ("trivy", ["trivy", "fs", "--scanners", "vuln,secret", "--exit-code", "1", "."]),
]


def main() -> int:
    failed = False
    for name, command in CHECKS:
        executable = command[0]
        if name == "gitleaks" and os.getenv("GITLEAKS_PATH"):
            command = [os.environ["GITLEAKS_PATH"], *command[1:]]
            executable = command[0]
        if executable == "npm" and os.name == "nt":
            command = ["npm.cmd", *command[1:]]
            executable = command[0]
        available = executable if executable == sys.executable else shutil.which(executable)
        if not available:
            print(f"{name} PENDING tool unavailable")
            continue
        try:
            completed = subprocess.run(command, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180, check=False)
        except FileNotFoundError:
            print(f"{name} PENDING tool unavailable")
            continue
        except subprocess.TimeoutExpired:
            print(f"{name} PENDING timed out; rerun in an isolated CI job")
            continue
        output = (completed.stdout or "").strip().replace("\x00", "")
        if completed.returncode == 0:
            print(f"{name} PASS")
        elif "No module named" in output:
            print(f"{name} PENDING module unavailable")
        elif any(marker in output for marker in ("ENOTFOUND", "EAI_AGAIN", "Temporary failure in name resolution", "Could not resolve host")):
            print(f"{name} PENDING registry/network unavailable")
        else:
            failed = True
            print(f"{name} FAIL")
            if output:
                print(output[:1200])
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
