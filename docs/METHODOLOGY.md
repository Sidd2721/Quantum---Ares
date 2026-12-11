# Product methodology

The canonical pipeline parses JSON, YAML, and Terraform into one bounded graph,
runs five deterministic engines, and computes the Security Index from the
weighted components in [`SCORING.md`](SCORING.md). Findings are evidence-first:
they carry a rule identifier, severity, affected nodes, mappings, remediation,
and confidence.

The UI is a review surface for that evidence. It does not replace a human
architecture review, a penetration test, a certification audit, or a provider
health check. Public claims are measured in [`CLAIMS.md`](CLAIMS.md).
