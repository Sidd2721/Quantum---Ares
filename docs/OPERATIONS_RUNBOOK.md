# Operations runbook

## Readiness and logs

- Render health check: `GET /api/v1/health`.
- Readiness check: `GET /ready` verifies database connectivity and returns a
  stable 200/503 result without exposing credentials.
- Every response has an `X-Request-ID`; preserve it when escalating a failure.
- Authenticated and PDF responses are `no-store`; do not paste bearer tokens or
  report bodies into incident channels.

## Deploy and rollback

1. Deploy the reviewed branch through the provider’s normal preview flow.
2. Set `ENV=production`, exact `CORS_ORIGINS`, pooled `DATABASE_URL`, durable
   `REPORT_SIGNING_KEY`, and the provider proxy CIDRs.
3. Run the smoke command in `docs/DEPLOY.md` and record V29 evidence.
4. If health or smoke fails, stop traffic and roll back to the last known-good
   image/commit. Never “fix” a live database by deleting rows manually.

## Signing key rotation

The current release has one configured RSA signing key and stores the public key
with each report. Rotation is a controlled maintenance action: provision the
new key in the secret manager, deploy it, verify new reports with the published
key, and retain the old public keys for historical report verification before
retiring the old secret. A multi-key ring is a follow-up item, not claimed as
implemented here.

## Recovery and retention

Startup reaps scans stuck beyond `STALE_SCAN_SECONDS`. Account/scan deletion is
available in the v1 API; database backup retention and provider restore drills
remain environment-owner responsibilities.
