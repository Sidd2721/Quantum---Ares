# CI integration

QUANTUM-ARES accepts JSON, YAML, or Terraform infrastructure fixtures and
returns deterministic findings. The v1 API is intended to be called from CI
after the build artifact is produced.

## GitHub Actions pattern

```yaml
- name: Validate infrastructure
  env:
    QARES_API_URL: ${{ secrets.QARES_API_URL }}
    QARES_ACCESS_TOKEN: ${{ secrets.QARES_ACCESS_TOKEN }}
  shell: bash
  run: |
    curl --fail-with-body \
      -H "Authorization: Bearer ${QARES_ACCESS_TOKEN}" \
      -F "name=${GITHUB_REPOSITORY}@${GITHUB_SHA}" \
      -F "file=@infra/architecture.json;type=application/json" \
      "${QARES_API_URL}/api/v1/validate" > scan.json
    test "$(jq -r .status scan.json)" = pending
    echo "scan_id=$(jq -r .scan_id scan.json)" >> "$GITHUB_OUTPUT"
```

The job should poll `/api/v1/scans/{scan_id}/status` until `complete` or
`failed`, then fetch `/api/v1/scans/{scan_id}`. Fail the pipeline on the
organization's chosen threshold (for example, a `Critical` finding or a
Security Index below 70). Do not put bearer tokens in source, logs, artifacts,
or pull-request comments.

## SARIF handoff

The results view exports JSON, CSV, and SARIF. Upload the SARIF file with the
GitHub code-scanning upload action only after reviewing whether findings may
contain sensitive topology names. The SARIF export is a representation of
the scan; it does not turn QUANTUM-ARES into a certification authority.

## Local contract check

```powershell
python scripts/verify.py
```

The verifier marks provider-dependent live checks as `PENDING` unless their
explicit environment inputs are supplied.
