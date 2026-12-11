"""Small deterministic accessibility/truthfulness source gate."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    source = "\n".join(path.read_text(encoding="utf-8", errors="ignore") for path in (ROOT / "src").rglob("*.tsx"))
    checks = {
        "focus-visible": "focus-visible" in (ROOT / "src" / "styles" / "index.css").read_text(encoding="utf-8"),
        "reduced-motion": "prefers-reduced-motion" in (ROOT / "src" / "styles" / "index.css").read_text(encoding="utf-8"),
        "alerts": 'role="alert"' in source and 'role="status"' in source,
        "labels": "aria-label" in source and "aria-pressed" in source,
        "no-dangerous-html": "dangerouslySetInnerHTML" not in source,
        "truthful-anchor": "not_anchored" in (ROOT / "README.md").read_text(encoding="utf-8"),
    }
    failed = [name for name, passed in checks.items() if not passed]
    for name, passed in checks.items():
        print(f"{name} {'PASS' if passed else 'FAIL'}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
