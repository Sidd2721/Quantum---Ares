import argparse
import sys

from quantum_ares_core.pipeline import run_pipeline


def main():
    parser = argparse.ArgumentParser(description="QUANTUM-ARES Core CLI")
    parser.add_argument("command", choices=["validate", "report"], help="Action to perform")
    parser.add_argument("file", help="Infrastructure file (.json, .yaml, .tf)")

    args = parser.parse_args()

    try:
        result = run_pipeline(args.file)
        final_scores = result["scores"]
        all_violations = result["violations"]
        confidence = result["confidence"]

        if args.command == "validate":
            print("\n" + "=" * 40)
            print(" QUANTUM-ARES VALIDATION RESULT")
            print("=" * 40)
            print(f" SECURITY INDEX:  {final_scores['security_index']} ({final_scores['color'].upper()})")
            print(f" Violations:      {len(all_violations)}")
            print(f" Confidence:      {confidence['score']}% ({confidence['level']})")
            print("-" * 40)
            print(f" Zero Trust:      {final_scores['zt_score']}")
            print(f" Quantum Risk:    {final_scores['qvi']} (lower is better)")
            print(f" Attack Path:     {final_scores['attack_path_score']}")
            print(f" Supply Chain:    {final_scores['supply_chain_score']}")
            print(f" Compliance:      {final_scores['compliance_score']}%")
            print("=" * 40 + "\n")

        elif args.command == "report":
            print("Report generation via CLI coming soon (PDF engine active).")

    except Exception as e:
        print(f"ERROR: {str(e)}")
        sys.exit(1)


if __name__ == "__main__":
    main()
