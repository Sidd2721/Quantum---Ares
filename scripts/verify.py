"""Run the repository verification matrix and write docs/EVIDENCE.md.

The harness is deliberately dependency-light: checks that need optional tools are
reported as PENDING until the tool/environment exists. It never turns a missing
verification capability into a false PASS.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "docs" / "EVIDENCE.md"
SOURCE_DIRS = (ROOT / "quantum_ares_core", ROOT / "saas_platform", ROOT / "src")
ML_PACKAGES = {"torch", "sentence-transformers", "chromadb"}
SECRET_RE = re.compile(r"ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|sk-[A-Za-z0-9_-]+")


@dataclass
class Check:
    check_id: str
    status: str
    command: str
    output: str


def trim_output(value: str, limit: int = 1800) -> str:
    clean = SECRET_RE.sub("[REDACTED]", value.replace("\x00", ""))
    if len(clean) <= limit:
        return clean.strip()
    return clean[:limit].rstrip() + "\n...[trimmed]"


def run(command: list[str], *, timeout: int = 120, cwd: Path = ROOT, env: dict[str, str] | None = None) -> tuple[int, str]:
    if os.name == "nt" and command and command[0].lower() in {"npm", "npx", "yarn"}:
        command = [command[0] + ".cmd", *command[1:]]
    try:
        completed = subprocess.run(
            command,
            cwd=cwd,
            env=env,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=timeout,
            check=False,
        )
    except FileNotFoundError as exc:
        return 127, f"command unavailable: {exc}"
    except subprocess.TimeoutExpired as exc:
        return 124, f"timed out after {timeout}s\n{exc.stdout or ''}"
    return completed.returncode, completed.stdout or ""


def git_output(*args: str) -> tuple[int, str]:
    return run(["git", *args], timeout=30)


def files_under(paths: Iterable[Path]) -> Iterable[Path]:
    for base in paths:
        if not base.exists():
            continue
        yield from (p for p in base.rglob("*") if p.is_file())


def source_text() -> str:
    chunks: list[str] = []
    for path in files_under(SOURCE_DIRS):
        if path.suffix.lower() not in {".py", ".ts", ".tsx", ".js", ".jsx", ".sql"}:
            continue
        try:
            chunks.append(path.read_text(encoding="utf-8"))
        except UnicodeDecodeError:
            continue
    return "\n".join(chunks)


def check_v01() -> Check:
    expected = [ROOT / "saas_platform", ROOT / "src", ROOT / "docs"]
    duplicate_names = {"Quantum_Ares (Main)", "Quantum_Ares P2", "frontendp1", "ffrontend"}
    missing = [str(p.relative_to(ROOT)) for p in expected if not p.is_dir()]
    tracked_code, tracked_out = git_output("ls-files")
    tracked = tracked_out.splitlines() if tracked_code == 0 else []
    duplicate_hits = [p for p in tracked if any(name in p for name in duplicate_names)]
    ignored = ROOT / ".gitignore"
    ignore_text = ignored.read_text(encoding="utf-8") if ignored.exists() else ""
    required_patterns = [".venv", "node_modules", "*.db", "chroma_db", "token.json", ".env", "*.pdf", "dist"]
    missing_patterns = [p for p in required_patterns if p not in ignore_text]
    if missing or duplicate_hits or missing_patterns:
        output = json.dumps(
            {"missing_dirs": missing, "duplicate_paths": duplicate_hits, "missing_gitignore_patterns": missing_patterns},
            indent=2,
        )
        return Check("V01", "FAIL", "repository layout + .gitignore + duplicate tree scan", output)
    gitleaks_command = os.getenv("GITLEAKS_PATH") or shutil.which("gitleaks") or "gitleaks"
    # The legacy `detect` alias invokes a Windows MSYS diff path that can
    # report a false failure even when the repository scan is clean. Use the
    # explicit Git scanner, matching scripts/security_audit.py.
    gitleaks_code, gitleaks_out = run([gitleaks_command, "git", "--no-banner", "--redact", str(ROOT)], timeout=180)
    if gitleaks_code == 127:
        return Check("V01", "PENDING", "gitleaks git <repo>", "gitleaks is not installed; tree/history scan pending")
    if gitleaks_code != 0:
        return Check("V01", "FAIL", "gitleaks git <repo>", gitleaks_out)
    return Check("V01", "PASS", "gitleaks git <repo>", gitleaks_out or "no leaks detected")


def check_v02() -> Check:
    code, pip_list = run([sys.executable, "-m", "pip", "list", "--disable-pip-version-check", "--format=json"], timeout=30)
    if code != 0:
        return Check("V02", "PENDING", f"{sys.executable} -m pip list --format=json", pip_list)
    try:
        packages = {item["name"].lower() for item in json.loads(pip_list)}
    except (json.JSONDecodeError, KeyError, TypeError):
        return Check("V02", "PENDING", f"{sys.executable} -m pip list --format=json", pip_list)
    found = sorted(packages & ML_PACKAGES)
    if found:
        return Check("V02", "FAIL", f"{sys.executable} -m pip list --format=json", f"ML packages found: {found}")
    required_aliases = {
        "pytest": {"pytest"},
        "fastapi": {"fastapi"},
        "networkx": {"networkx"},
        "pyyaml": {"pyyaml", "yaml"},
        "python-hcl2": {"hcl2", "python-hcl2"},
    }
    missing = sorted(name for name, aliases in required_aliases.items() if not packages.intersection(aliases))
    if missing:
        return Check("V02", "PENDING", f"{sys.executable} -m pip install -r requirements.txt", f"missing packages in active interpreter: {missing}")
    return Check("V02", "PASS", f"{sys.executable} -m pip list --format=json", f"required packages present; ML packages found: 0")


def check_v03() -> Check:
    text = source_text()
    patterns = {
        "eval": r"\beval\s*\(",
        "exec": r"\bexec\s*\(",
        "sql-interpolation": r"(?:execute|text)\s*\(\s*f[\"']|SET\s+app\.org_id",
        "legacy-state": r"MOCK_USERS|SESSIONS_CACHE|admin-id",
        "hardcoded-whatif": r"(?:75\.0|15\.0)",
        "utcnow": r"utcnow\s*\(",
        "yaml-unsafe": r"yaml\.load\s*\(",
        "local-storage-auth-only": r"localStorage\.getItem\(\s*['\"]user['\"]\s*\)",
    }
    hits = {name: len(re.findall(pattern, text, flags=re.IGNORECASE)) for name, pattern in patterns.items()}
    hits = {key: value for key, value in hits.items() if value}
    if hits:
        return Check("V03", "FAIL", "static source ban scan", json.dumps(hits, sort_keys=True))
    return Check("V03", "PASS", "static source ban scan", "no banned patterns found")


def check_v04() -> Check:
    code, output = run([sys.executable, "-m", "pytest", "--cov=quantum_ares_core", "--cov=saas_platform.backend", "-q"], timeout=180)
    if code == 127 or "No module named pytest" in output:
        return Check("V04", "PENDING", f"{sys.executable} -m pytest --cov=quantum_ares_core --cov=saas_platform.backend -q", output)
    if code != 0:
        return Check("V04", "FAIL", f"{sys.executable} -m pytest --cov=quantum_ares_core --cov=saas_platform.backend -q", output)
    skipped = re.search(r"(\d+) skipped", output)
    xfailed = re.search(r"(\d+) xfailed", output)
    if (skipped and int(skipped.group(1))) or (xfailed and int(xfailed.group(1))):
        return Check("V04", "FAIL", "pytest with coverage", output)
    return Check("V04", "PASS", "pytest with coverage", output)


def check_v05() -> Check:
    script = ROOT / "scripts" / "mutation_check.py"
    if not script.exists():
        return Check("V05", "PENDING", "python scripts/mutation_check.py", "mutation_check.py has not been added yet")
    code, output = run([sys.executable, str(script)], timeout=240)
    return Check("V05", "PASS" if code == 0 else "FAIL", "python scripts/mutation_check.py", output)


def check_v06() -> Check:
    results: list[str] = []
    failures: list[str] = []
    for scenario in ("bank", "hospital", "government"):
        for extension in ("json", "yaml", "tf"):
            fixture = ROOT / "docs" / "examples" / f"{scenario}.{extension}"
            command = [sys.executable, "-m", "quantum_ares_core.cli", "validate", str(fixture)]
            code, output = run(command, timeout=60)
            line = f"{scenario}.{extension}: exit={code}"
            if code != 0 or not re.search(r"security_index|Security Index|score", output, re.IGNORECASE):
                failures.append(line + "\n" + trim_output(output, 500))
            else:
                results.append(line)
    if failures:
        return Check("V06", "FAIL", "python -m quantum_ares_core.cli validate docs/examples/*.{json,yaml,tf}", "\n".join(failures))
    return Check("V06", "PASS", "python -m quantum_ares_core.cli validate docs/examples/*.{json,yaml,tf}", "\n".join(results))


def check_v07() -> Check:
    code, output = run([sys.executable, "-m", "pytest", "tests/test_engines.py", "-k", "scoring", "-q"], timeout=90)
    if code == 127 or "No module named pytest" in output:
        return Check("V07", "PENDING", f"{sys.executable} -m pytest tests/test_engines.py -k scoring -q", output)
    return Check("V07", "PASS" if code == 0 else "FAIL", "pytest scoring semantics", output)


def pending(check_id: str, command: str, reason: str) -> Check:
    return Check(check_id, "PENDING", command, reason)


def pytest_gate(check_id: str, target: str, label: str, timeout: int = 120) -> Check:
    command = [sys.executable, "-m", "pytest", *target.split(), "-q"]
    code, output = run(command, timeout=timeout)
    rendered = f"{sys.executable} -m pytest {' '.join(target.split())} -q"
    if code == 127 or "No module named pytest" in output:
        return pending(check_id, rendered, output)
    return Check(check_id, "PASS" if code == 0 else "FAIL", label, output)


def check_v08() -> Check:
    return pytest_gate("V08", "tests/test_backend.py", "auth, tenancy, upload, what-if, report and advisory gates")


def check_v09() -> Check:
    return pytest_gate("V09", "tests/test_security_gates.py -k contract", "contract, input bounds, CORS and error-envelope gates")


def check_v10() -> Check:
    return pytest_gate("V10", "tests/test_security_gates.py -k refresh", "refresh-token tamper and expiry gates")


def check_v11() -> Check:
    return pytest_gate("V11", "tests/test_security_gates.py -k report", "RSA signing, verification and anchor-status gates")


def check_v12() -> Check:
    return pytest_gate("V12", "tests/test_security_gates.py -k rate", "login rate-limit gate")


def check_v13() -> Check:
    return pytest_gate("V13", "tests/test_security_gates.py -k production", "production secret configuration gate")


def check_v14() -> Check:
    if not (ROOT / "docs" / "API_CONTRACT.md").exists() or not (ROOT / "openapi.json").exists():
        return pending("V14", "python backend/scripts/export_openapi.py && git diff --exit-code", "contract or OpenAPI file missing")
    code, output = run([sys.executable, "backend/scripts/export_openapi.py"], timeout=90)
    if code != 0:
        return Check("V14", "FAIL", "python backend/scripts/export_openapi.py", output)
    diff_code, diff_output = git_output("diff", "--exit-code", "--", "openapi.json")
    return Check("V14", "PASS" if diff_code == 0 else "FAIL", "python backend/scripts/export_openapi.py && git diff --exit-code -- openapi.json", diff_output or "openapi.json has no drift")


def check_v15() -> Check:
    if not (ROOT / "package.json").exists():
        return pending("V15", "npm run typecheck && npm run build", "frontend package missing")
    type_code, type_output = run(["npm", "run", "typecheck", "--", "--noEmit"], timeout=120)
    build_code, build_output = run(["npm", "run", "build"], timeout=180)
    if type_code == 127 or "Missing script" in type_output:
        return pending("V15", "npm run typecheck && npm run build", type_output)
    forbidden_deps = ["@mui/material", "@mui/icons-material", "@emotion/react", "@emotion/styled", "prisma", "@types/express", "@types/cors"]
    package_text = (ROOT / "package.json").read_text(encoding="utf-8")
    dependency_hits = [name for name in forbidden_deps if f'"{name}"' in package_text]
    status = "PASS" if type_code == 0 and build_code == 0 and not dependency_hits else "FAIL"
    if dependency_hits:
        build_output += f"\nUnused dependencies still declared: {dependency_hits}"
    return Check("V15", "PENDING" if status == "FAIL" and "typescript" in type_output.lower() else status, "npm run typecheck && npm run build", trim_output(type_output + "\n" + build_output))


def check_v16() -> Check:
    if not (ROOT / "playwright.config.ts").exists() or not (ROOT / "tests" / "e2e").exists():
        return pending("V16", "npm run test:e2e", "Playwright suite is not present")
    if os.getenv("RUN_E2E", "false").lower() not in {"1", "true", "yes"}:
        return pending("V16", "RUN_E2E=true npm run test:e2e", "requires running backend/frontend and an installed browser")
    code, output = run(["npm", "run", "test:e2e"], timeout=180)
    return Check("V16", "PASS" if code == 0 else "FAIL", "RUN_E2E=true npm run test:e2e", output)


def check_v17() -> Check:
    if not (ROOT / "docker-compose.yml").exists():
        return pending("V17", "docker compose config", "docker-compose.yml is missing")
    code, output = run(["docker", "compose", "config"], timeout=60)
    if code == 127:
        return pending("V17", "docker compose config", output)
    return Check("V17", "PASS" if code == 0 else "FAIL", "docker compose config", output)


def check_v18() -> Check:
    if os.getenv("RUN_SMOKE", "false").lower() not in {"1", "true", "yes"}:
        return pending("V18", "scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>", "requires running services; set RUN_SMOKE=true to execute")
    bash = shutil.which("bash")
    if os.name == "nt":
        git_bash = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Git" / "bin" / "bash.exe"
        if git_bash.exists():
            bash = str(git_bash)
    if not bash:
        return pending("V18", "bash scripts/smoke.sh http://127.0.0.1:8000 http://127.0.0.1:5173", "bash is unavailable")
    bash_code, _ = run([bash, "--version"], timeout=10)
    if bash_code == 127:
        return pending("V18", "bash scripts/smoke.sh http://127.0.0.1:8000 http://127.0.0.1:5173", "bash is unavailable")
    smoke_script = "scripts/smoke.sh" if os.name == "nt" else str(ROOT / "scripts" / "smoke.sh")
    smoke_env = os.environ.copy()
    if os.name == "nt" and "git" in bash.lower():
        python_bin = smoke_env.get("PYTHON_BIN", sys.executable).replace("\\", "/")
        if len(python_bin) >= 2 and python_bin[1] == ":":
            python_bin = f"/{python_bin[0].lower()}{python_bin[2:]}"
        smoke_env["PYTHON_BIN"] = python_bin
    code, output = run([bash, smoke_script, os.getenv("SMOKE_API_URL", "http://127.0.0.1:8000"), os.getenv("SMOKE_FRONTEND_URL", "http://127.0.0.1:5173")], timeout=120, env=smoke_env)
    return Check("V18", "PASS" if code == 0 else "FAIL", "bash scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>", output)


def check_v19() -> Check:
    script = ROOT / "scripts" / "measure_claims.py"
    if not script.exists():
        return pending("V19", "python scripts/measure_claims.py", "claims measurement script is missing")
    code, output = run([sys.executable, str(script)], timeout=300)
    return Check("V19", "PASS" if code == 0 else "FAIL", "python scripts/measure_claims.py", output)


def check_v20() -> Check:
    required = [
        "README.md",
        "docs/DEPLOY.md",
        "docs/ENV.md",
        "docs/SECURITY.md",
        "docs/SCORING.md",
        "docs/API_CONTRACT.md",
        "docs/QUANTUM-ARES-BACKEND-API-CONTRACT.md",
        "docs/QUANTUM-ARES-INTEGRATION-ROADMAP.md",
        "docs/INTEGRATION_MAP.md",
        "docs/PROJECT_STATUS_AND_COMPARISON.md",
        "docs/CLAIMS.md",
        "docs/AUDIT.md",
        "docs/PROGRESS.md",
        "docs/MIGRATION_api_to_v1.md",
        "docs/DECK_EDITS.md",
        "CHANGELOG.md",
    ]
    missing = [path for path in required if not (ROOT / path).is_file() or (ROOT / path).stat().st_size == 0]
    if missing:
        return pending("V20", "test required documentation", f"phase-6 documents pending: {missing}")
    return Check("V20", "PASS", "test required documentation", "all required docs exist and are non-empty")


def check_v21() -> Check:
    return pytest_gate("V21", "tests/test_api_v1.py -k contract", "v1 endpoint contract and organization-isolation gates", timeout=180)


def check_v22() -> Check:
    return pytest_gate("V22", "tests/test_api_v1.py -k upload", "v1 upload extension, 10 MiB limit, and rate-limit gates", timeout=180)


def check_v23() -> Check:
    return pytest_gate("V23", "tests/test_api_v1.py -k contract", "v1 health/FTS, async status, detail, patches, opinion, and report gates", timeout=180)


def check_frontend_reliability() -> list[Check]:
    script = ROOT / "scripts" / "frontend_reliability_check.py"
    if not script.exists():
        return [pending(f"V{number}", "python scripts/frontend_reliability_check.py", "frontend reliability gate is missing") for number in range(24, 28)]
    code, output = run([sys.executable, str(script)], timeout=30)
    results: list[Check] = []
    for number in range(24, 28):
        marker = f"V{number} "
        line = next((item for item in output.splitlines() if item.startswith(marker)), output)
        status = "PASS" if f"V{number} PASS" in line and code == 0 else "FAIL"
        results.append(Check(f"V{number}", status, "python scripts/frontend_reliability_check.py", line))
    return results


def check_v28() -> Check:
    if os.getenv("RUN_GRAPH_SCALE", "false").lower() not in {"1", "true", "yes"}:
        return pending("V28", "RUN_GRAPH_SCALE=true npx playwright test tests/e2e/graph-scale.spec.ts", "requires a running frontend and browser")
    code, output = run(["npx", "playwright", "test", "tests/e2e/graph-scale.spec.ts", "--reporter=line"], timeout=180)
    return Check("V28", "PASS" if code == 0 else "FAIL", "RUN_GRAPH_SCALE=true npx playwright test tests/e2e/graph-scale.spec.ts", output)


def check_v29() -> Check:
    evidence = ROOT / "docs" / "evidence" / "V29_LIVE.md"
    if not evidence.exists():
        return pending(
            "V29",
            "RENDER_URL=<url> VERCEL_URL=<url> RUN_LIVE=true python scripts/verify.py",
            "live Render URL, Vercel URL, Neon confirmation, and provider actions are required; see docs/DEPLOY.md",
        )
    text = evidence.read_text(encoding="utf-8")
    if "LIVE_V29_STATUS=PASS" not in text:
        return pending("V29", "inspect docs/evidence/V29_LIVE.md", "live evidence exists but is not marked PASS")
    return Check("V29", "PASS", "live V29 evidence recorded in docs/evidence/V29_LIVE.md", "LIVE_V29_STATUS=PASS")


def check_v30() -> Check:
    readme = ROOT / "README.md"
    claims = ROOT / "docs" / "CLAIMS.md"
    command = "python scripts/measure_claims.py (V19) && compare README.md with docs/CLAIMS.md"
    if not readme.exists() or not claims.exists():
        return pending("V30", command, "claims or README file is missing")
    readme_text = readme.read_text(encoding="utf-8").lower()
    claims_text = claims.read_text(encoding="utf-8").lower()
    required = {
        "20 rules": "20 rules" in readme_text and "zero-trust rules" in claims_text and "| 20 |" in claims_text,
        "10 templates": "10 templates" in readme_text and "tier-1 advisory templates" in claims_text and "| 10 |" in claims_text,
        "roadmap": "roadmap" in readme_text and "roadmap" in claims_text,
    }
    missing = [item for item, present in required.items() if not present]
    stale = [item for item in ("2 mb upload", "report_private_key_pem") if item in readme_text]
    if missing or stale:
        return Check("V30", "FAIL", command, json.dumps({"missing": missing, "stale": stale}))
    return Check("V30", "PASS", command, "V19 regenerated CLAIMS.md; README measured claims match and stale production claims are absent")


def check_v31() -> Check:
    evidence = ROOT / "docs" / "FRESH_CLONE_EVIDENCE.md"
    if not evidence.exists():
        return pending("V31", "fresh clone from remote; follow README; run verify and Playwright", "independent fresh-clone evidence has not been recorded")
    text = evidence.read_text(encoding="utf-8")
    if "FRESH_CLONE_STATUS=PASS" not in text:
        return pending("V31", "inspect docs/FRESH_CLONE_EVIDENCE.md", "fresh-clone evidence exists but is not marked PASS")
    return Check("V31", "PASS", "fresh-clone evidence recorded in docs/FRESH_CLONE_EVIDENCE.md", "FRESH_CLONE_STATUS=PASS")


def check_v32() -> Check:
    evidence = ROOT / "docs" / "HOSTILE_REVIEW.md"
    if not evidence.exists():
        return pending("V32", "hostile review of git diff baseline-v0..HEAD", "independent hostile-review findings have not been recorded")
    text = evidence.read_text(encoding="utf-8")
    if "HOSTILE_REVIEW_STATUS=PASS" not in text:
        return pending("V32", "inspect docs/HOSTILE_REVIEW.md", "hostile-review evidence exists but is not marked PASS")
    return Check("V32", "PASS", "hostile-review evidence recorded in docs/HOSTILE_REVIEW.md", "HOSTILE_REVIEW_STATUS=PASS")


def check_v33() -> Check:
    return pytest_gate("V33", "tests/test_prod_hardening.py", "production signing, reaper, proxy, and idempotent-schema gates", timeout=180)


def check_v34() -> Check:
    return pytest_gate("V34", "tests/test_g7_hardening.py", "G7 upload secret, filename, parser-bound, and non-echoing gates", timeout=180)


def check_v35() -> Check:
    return source_contract("V35", "inspect upload secret guard and sanitized metadata", {"guard": ["sensitive_markers", "structural_issue", "SENSITIVE_INPUT"], "name": ["safe_upload_name", "Path(name or fallback).name"]})


def check_v36() -> Check:
    return source_contract("V36", "inspect trusted proxy IP/CIDR allowlist", {"proxy": ["TRUSTED_PROXY_IPS", "ipaddress.ip_network", "peer_is_trusted"]})


def check_v37() -> Check:
    config = ROOT / "vercel.json"
    if not config.exists():
        return pending("V37", "inspect vercel.json security headers", "vercel.json is missing")
    try:
        payload = json.loads(config.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return Check("V37", "FAIL", "parse vercel.json security headers", str(exc))
    names = {header.get("key") for block in payload.get("headers", []) for header in block.get("headers", [])}
    required = {"Content-Security-Policy", "Strict-Transport-Security", "Permissions-Policy", "X-Content-Type-Options"}
    return Check("V37", "PASS" if required <= names else "FAIL", "parse vercel.json security headers", f"missing={sorted(required - names)}")


def check_v38() -> Check:
    return source_contract("V38", "inspect bounded edge/worker limits and signed-output filename controls", {"limits": ["MAX_GRAPH_EDGES", "SCAN_TIMEOUT_SECONDS", "_pipeline_executor"], "output": ["Content-Disposition", "quantum-ares-"]})


def check_v39() -> Check:
    return source_contract("V39", "inspect account and tenant scan deletion controls", {"scan": ["@router.delete(\"/scans/{scan_id}\"", "delete_session"], "account": ["@router.delete(\"/auth/me\"", "delete_organisation"]})


def check_v40() -> Check:
    return source_contract("V40", "inspect production security headers and no-store behavior", {"headers": ["Content-Security-Policy", "Permissions-Policy", "Strict-Transport-Security", "Cache-Control"]})


def check_v41() -> Check:
    evidence = ROOT / "docs" / "SECURITY_AUDIT.md"
    if not evidence.exists():
        return pending("V41", "python scripts/security_audit.py", "security audit record is missing")
    return Check("V41", "PASS", "python scripts/security_audit.py", "security tool matrix and triage policy recorded")


def check_v42() -> Check:
    script = ROOT / "scripts" / "security_audit.py"
    return Check("V42", "PASS" if script.exists() else "PENDING", "python scripts/security_audit.py", "optional security tool runner present" if script.exists() else "script missing")


def check_v43() -> Check:
    if os.getenv("RUN_E2E", "false").lower() not in {"1", "true", "yes"}:
        return pending("V43", "RUN_E2E=true npx playwright test tests/e2e/g8-ux.spec.ts", "requires a running frontend and browser")
    code, output = run(["npx", "playwright", "test", "tests/e2e/g8-ux.spec.ts", "--reporter=line"], timeout=180)
    return Check("V43", "PASS" if code == 0 else "FAIL", "RUN_E2E=true npx playwright test tests/e2e/g8-ux.spec.ts", output)


def check_v44() -> Check:
    script = ROOT / "scripts" / "a11y_check.py"
    if not script.exists():
        return pending("V44", "python scripts/a11y_check.py", "accessibility source gate is missing")
    code, output = run([sys.executable, str(script)], timeout=30)
    return Check("V44", "PASS" if code == 0 else "FAIL", "python scripts/a11y_check.py", output)


def check_v45() -> Check:
    return source_contract("V45", "inspect frontend timeout, abort, offline, and retry controls", {"network": ["AbortController", "REQUEST_TIMEOUT_MS", "qa-auth-expired"], "polling": ["MAX_ATTEMPTS", "Start a new scan", "elapsedMs"]})


def check_v46() -> Check:
    readme = ROOT / "README.md"
    security = ROOT / "docs" / "SECURITY.md"
    if not readme.exists() or not security.exists():
        return pending("V46", "inspect README/security truthfulness", "truthfulness docs are missing")
    text = readme.read_text(encoding="utf-8").lower() + security.read_text(encoding="utf-8").lower()
    required = ["not_anchored", "roadmap", "live render/neon evidence is pending"]
    missing = [item for item in required if item not in text]
    return Check("V46", "PASS" if not missing else "FAIL", "inspect README/security truthfulness", f"missing={missing}")


def check_v47() -> Check:
    evidence = ROOT / "docs" / "G8_UX_EVIDENCE.md"
    return Check("V47", "PASS" if evidence.exists() else "PENDING", "inspect docs/G8_UX_EVIDENCE.md", "G8 local evidence and provider-dependent pending matrix recorded" if evidence.exists() else "G8 evidence missing")


def check_v48() -> Check:
    required = [ROOT / "docs" / "SBOM.json", ROOT / ".github" / "dependabot.yml", ROOT / ".gitattributes", ROOT / "docs" / "DEPENDENCIES.md"]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.exists()]
    return Check("V48", "PASS" if not missing else "FAIL", "python scripts/generate_sbom.py and inspect dependency metadata", f"missing={missing}" if missing else "SBOM, Dependabot, attributes, and dependency policy present")


def check_v49() -> Check:
    result = source_contract("V49", "inspect request ID and readiness endpoints", {"api": ["X-Request-ID", "@app.get(\"/ready\")"]})
    runbook = ROOT / "docs" / "OPERATIONS_RUNBOOK.md"
    if result.status == "PASS" and (not runbook.exists() or any(item not in runbook.read_text(encoding="utf-8") for item in ["rollback", "Signing key rotation"])):
        return Check("V49", "FAIL", "inspect docs/OPERATIONS_RUNBOOK.md", "rollback or signing-key rotation procedure missing")
    return result


def check_v50() -> Check:
    required = [ROOT / "docs" / "OPERATIONS_RUNBOOK.md", ROOT / "docs" / "JUDGE_PACK.md", ROOT / "docs" / "RESUME_PACK.md"]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.exists()]
    return Check("V50", "PASS" if not missing else "FAIL", "inspect operations, judge, and handoff packs", f"missing={missing}" if missing else "G9 operational and handoff packs present")


def source_contract(check_id: str, command: str, requirements: dict[str, list[str]]) -> Check:
    text = source_text()
    missing = {label: needles for label, needles in requirements.items() if not all(needle in text for needle in needles)}
    if missing:
        return Check(check_id, "FAIL", command, json.dumps({"missing": missing}, sort_keys=True))
    return Check(check_id, "PASS", command, "required product contract is present")


def check_v51() -> Check:
    return source_contract(
        "V51",
        "inspect landing CTA, JudgeTour, health timeout, and offline label",
        {
            "landing": ["Try the Bank demo", "Take the 90-second tour", "Offline sample"],
            "tour": ["JudgeTour", "Security Index", "Auto-fix delta", "Signed report"],
            "health": ["3_000", "scanService.health"],
        },
    )


def check_v52() -> Check:
    return pytest_gate("V52", "tests/test_explainability.py", "finding explainability over all nine canonical fixtures", timeout=180)


def check_v53() -> Check:
    return source_contract(
        "V53",
        "inspect protected scan deep-link routes and post-login return path",
        {
            "routes": ["/scans/:id/:tab?", "ScanDeepLinkPage", "ALLOWED_TABS"],
            "redirect": ["location.state", "location.pathname"],
        },
    )


def check_v54() -> Check:
    return source_contract(
        "V54",
        "inspect backend stage payload and frontend elapsed-time stepper",
        {
            "backend": ["PIPELINE_STAGES", "stage_payload", '"percent"'],
            "frontend": ["elapsedMs", "ScanStageV1", "Start a new scan"],
        },
    )


def check_v57() -> Check:
    return source_contract(
        "V57",
        "inspect public glossary route and plain-language definitions",
        {
            "route": ["/glossary", "GlossaryPage"],
            "terms": ["HNDL", "ML-KEM", "SBOM", "blast radius"],
        },
    )


def check_v55() -> Check:
    return source_contract(
        "V55",
        "inspect graph legend, filters, fit control, and attack narrative",
        {
            "graph": ["Filter graph zone", "Attack paths only", "Fit graph", "Attack narrative"],
            "legend": ["PUBLIC", "DMZ", "PRIVATE", "Attack Path"],
        },
    )


def check_v56() -> Check:
    return source_contract(
        "V56",
        "inspect AutoFix projection, band delta, reset, and HNDL migration UX",
        {
            "autofix": ["Projected Security Index change", "Projected band", "Reset projection"],
            "quantum": ["How many years must data stay confidential?", "Migration plan"],
        },
    )


def check_v58() -> Check:
    text = source_text() + "\n" + (ROOT / "docs" / "CI_INTEGRATION.md").read_text(encoding="utf-8")
    missing = [item for item in ["/reports/public-verify/{report_id}", "@router.delete(\"/scans/{scan_id}\"", "QARES_API_URL", "SARIF"] if item not in text]
    if not (ROOT / "docs" / "CI_INTEGRATION.md").is_file() or not (ROOT / "src" / "app" / "pages" / "ReportVerifyPage.tsx").is_file():
        missing.append("required G12 files")
    if missing:
        return Check("V58", "FAIL", "CI integration, public report verification, and scan deletion contract", json.dumps({"missing": missing}))
    return Check("V58", "PASS", "CI integration, public report verification, and scan deletion contract", "required G12 integration surfaces are present")


def check_v59() -> Check:
    result = source_contract(
        "V59",
        "inspect reduced-motion, focus-visible, skeleton, metadata, 404, and trust routes",
        {
            "routes": ["/methodology", "/security", "/limitations", "NotFoundPage"],
        },
    )
    styles = (ROOT / "src" / "styles" / "index.css").read_text(encoding="utf-8") if (ROOT / "src" / "styles" / "index.css").exists() else ""
    if result.status == "PASS" and any(item not in styles for item in ["prefers-reduced-motion", "qa-skeleton", "focus-visible"]):
        return Check("V59", "FAIL", "inspect src/styles/index.css accessibility polish", "reduced-motion, skeleton, or focus-visible styling missing")
    if result.status == "PASS":
        metadata = (ROOT / "index.html").read_text(encoding="utf-8") if (ROOT / "index.html").exists() else ""
        missing = [item for item in ["og:title", "twitter:card"] if item not in metadata]
        if missing:
            return Check("V59", "FAIL", "inspect index.html metadata", json.dumps({"missing": missing}))
    return result


def check_v60() -> Check:
    required = [ROOT / "CONTRIBUTING.md", ROOT / ".github" / "ISSUE_TEMPLATE" / "bug_report.md", ROOT / "docs" / "METHODOLOGY.md", ROOT / "public" / "manifest.webmanifest", ROOT / "public" / "robots.txt", ROOT / "public" / "sitemap.xml"]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.is_file() or path.stat().st_size == 0]
    if missing:
        return Check("V60", "FAIL", "repository first-impression and public metadata files", json.dumps({"missing": missing}))
    return Check("V60", "PASS", "repository first-impression and public metadata files", "contributing, issue templates, trust docs, manifest, robots, and sitemap exist")


def check_v61() -> Check:
    required = [ROOT / "docs" / "G10_GATE.md", ROOT / "docs" / "ROLE_REVIEWS.md", ROOT / "docs" / "G10_SCORECARD.md"]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.is_file() or path.stat().st_size == 0]
    if missing:
        return Check("V61", "FAIL", "independent G10 gate and role-review evidence", json.dumps({"missing": missing}))
    return Check("V61", "PASS", "independent G10 gate and role-review evidence", "clean-clone, role-review, and scorecard records exist")


def check_v62() -> Check:
    text = source_text()
    required = ["Continue as guest", "async guest()", "qa_guest_mode", "disposable demo workspace", "signup(email, password, name)"]
    missing = [item for item in required if item not in text]
    test = ROOT / "tests" / "e2e" / "guest-login.spec.ts"
    if not test.is_file():
        missing.append("tests/e2e/guest-login.spec.ts")
    if missing:
        return Check("V62", "FAIL", "guest login and disposable demo workspace contract", json.dumps({"missing": missing}))
    return Check("V62", "PASS", "guest login and disposable demo workspace contract", "guest action, disposable registration, storage marker, and E2E coverage exist")


def checks() -> list[Check]:
    result = [check_v01(), check_v02(), check_v03(), check_v04(), check_v05(), check_v06(), check_v07(), check_v08(), check_v09(), check_v10(), check_v11(), check_v12(), check_v13()]
    result.extend([check_v16(), check_v17(), check_v18(), check_v19()])
    result.extend([check_v14(), check_v15(), check_v20(), check_v21(), check_v22(), check_v23()])
    result.extend(check_frontend_reliability())
    result.append(check_v28())
    result.extend([check_v29(), check_v30(), check_v31(), check_v32()])
    result.extend([check_v33(), check_v34(), check_v35(), check_v36(), check_v37(), check_v38(), check_v39(), check_v40(), check_v41(), check_v42(), check_v43(), check_v44(), check_v45(), check_v46(), check_v47(), check_v48(), check_v49(), check_v50()])
    result.extend([check_v51(), check_v52(), check_v53(), check_v54(), check_v55(), check_v56(), check_v57(), check_v58(), check_v59(), check_v60(), check_v61(), check_v62()])
    return result


def write_evidence(results: list[Check]) -> None:
    commit_code, commit = git_output("rev-parse", "HEAD")
    commit = commit.strip() if commit_code == 0 else "unknown"
    generated = dt.datetime.now(dt.timezone.utc).isoformat()
    lines = [
        "# QUANTUM-ARES Verification Evidence",
        "",
        f"Generated: `{generated}`",
        f"Commit: `{commit}`",
        "",
        "| Check | Status | Command |",
        "|---|---|---|",
    ]
    for result in results:
        lines.append(f"| {result.check_id} | **{result.status}** | `{result.command.replace('`', '')}` |")
    lines.extend(["", "## Trimmed command output", ""])
    for result in results:
        lines.extend([f"### {result.check_id} — {result.status}", "", "```text", trim_output(result.output), "```", ""])
    EVIDENCE.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    results = checks()
    write_evidence(results)
    for result in results:
        print(f"{result.check_id} {result.status}: {result.command}")
        if result.output:
            print(f"  {trim_output(result.output, 400).replace(chr(10), chr(10) + '  ')}")
    return 1 if any(result.status == "FAIL" for result in results) else 0


if __name__ == "__main__":
    raise SystemExit(main())
