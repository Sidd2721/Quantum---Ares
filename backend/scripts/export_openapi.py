"""Export the running FastAPI application's OpenAPI schema."""

import argparse
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from saas_platform.backend.main import app  # noqa: E402


def build_contract_app():
    """Use the real app so legacy and v1 routes cannot drift."""

    return app


def export_openapi(output_path: Path) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(build_contract_app().openapi(), indent=2) + "\n", encoding="utf-8")
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Export QUANTUM-ARES OpenAPI schema.")
    parser.add_argument("--output", type=Path, default=REPO_ROOT / "openapi.json")
    args = parser.parse_args()
    out = export_openapi(args.output)
    data = json.loads(out.read_text(encoding="utf-8"))
    print(f"Exported OpenAPI {data.get('openapi')} to {out} ({len(data.get('paths', {}))} paths, {len(data.get('components', {}).get('schemas', {}))} schemas)")


if __name__ == "__main__":
    main()
