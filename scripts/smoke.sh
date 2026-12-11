#!/usr/bin/env bash
set -u

API_BASE="${1:?usage: scripts/smoke.sh <RENDER_URL>/api/v1 <FRONTEND_URL>}"
FRONTEND_URL="${2:?usage: scripts/smoke.sh <RENDER_URL>/api/v1 <FRONTEND_URL>}"
API_BASE="${API_BASE%/}"
FRONTEND_URL="${FRONTEND_URL%/}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
PYTHON_BIN="${PYTHON_BIN:-python}"

pass() { printf 'PASS %s\n' "$1"; }
fail() { printf 'FAIL %s\n' "$1" >&2; exit 1; }
json_field() { "$PYTHON_BIN" -c 'import json,sys; value=json.load(sys.stdin); print(value[sys.argv[1]])' "$1"; }
json_status() { "$PYTHON_BIN" -c 'import json,sys; value=json.load(sys.stdin); print(value.get("status", ""))'; }

health="$(curl -fsS "$API_BASE/health")" || fail health
printf '%s' "$health" | "$PYTHON_BIN" -c 'import json,sys; d=json.load(sys.stdin); assert d.get("status")=="ok" and d.get("db")=="ok" and d.get("fts") in {"ok", "disabled"}' || fail health_payload
pass health

# Register a disposable smoke user unless the caller supplies a known test user.
SMOKE_EMAIL="${SMOKE_EMAIL:-smoke-$(date +%s)@example.invalid}"
SMOKE_PASSWORD="${SMOKE_PASSWORD:-QaSmoke-$(date +%s)-A9!}"
register="$(curl -fsS -X POST "$API_BASE/auth/register" -H 'Content-Type: application/json' -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\",\"name\":\"Smoke User\"}")" || fail register
TOKEN="$(printf '%s' "$register" | json_field access_token)" || fail register_token
REFRESH_TOKEN="$(printf '%s' "$register" | json_field refreshToken)" || fail refresh_token
pass register

login="$(curl -fsS -X POST "$API_BASE/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}")" || fail login
TOKEN="$(printf '%s' "$login" | json_field access_token)" || fail login_token
pass login

refresh="$(curl -fsS -X POST "$API_BASE/auth/refresh" -H 'Content-Type: application/json' -d "{\"refresh_token\":\"$REFRESH_TOKEN\"}")" || fail refresh
printf '%s' "$refresh" | json_field access_token >/dev/null || fail refresh_token_response
pass refresh

scan="$(curl -fsS -X POST "$API_BASE/validate" -H "Authorization: Bearer $TOKEN" -F 'demo=bank.json')" || fail demo_validate
SESSION_ID="$(printf '%s' "$scan" | json_field scan_id)" || fail session_id
pass demo_validate

status="pending"
for _ in $(seq 1 180); do
  status_payload="$(curl -fsS "$API_BASE/scans/$SESSION_ID/status" -H "Authorization: Bearer $TOKEN")" || fail status
  status="$(printf '%s' "$status_payload" | json_status)"
  case "$status" in
    complete) break ;;
    failed) fail scan_failed ;;
  esac
  sleep 1
done
[ "$status" = "complete" ] || fail scan_timeout
pass poll

curl -fsS "$API_BASE/scans" -H "Authorization: Bearer $TOKEN" >/dev/null || fail scans
detail="$(curl -fsS "$API_BASE/scans/$SESSION_ID" -H "Authorization: Bearer $TOKEN")" || fail detail
printf '%s' "$detail" | "$PYTHON_BIN" -c 'import json,sys; d=json.load(sys.stdin); assert d["status"]=="complete" and isinstance(d["findings"], list)' || fail detail_payload
pass scans

curl -fsS -X POST "$API_BASE/whatif" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"session_id\":\"$SESSION_ID\",\"fixes\":[\"FIX-Q-CRYPTO\"]}" >/dev/null || fail whatif
pass whatif

report="$(curl -fsS -X POST "$API_BASE/reports" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"session_id\":\"$SESSION_ID\"}")" || fail report
REPORT_ID="$(printf '%s' "$report" | json_field report_id)" || fail report_id
curl -fsS "$API_BASE/reports/$REPORT_ID/download" -H "Authorization: Bearer $TOKEN" -o "$TMP_DIR/report.pdf" || fail pdf_download
head -c 4 "$TMP_DIR/report.pdf" | grep -q '%PDF' || fail pdf_magic
pass pdf

curl -fsS -X POST "$API_BASE/reports/verify" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"report_id\":\"$REPORT_ID\"}" | grep -q '"valid":true' || fail verify
pass verify

cors_code="$(curl -sS -o /dev/null -w '%{http_code}' -X OPTIONS "$API_BASE/health" -H "Origin: $FRONTEND_URL" -H 'Access-Control-Request-Method: GET')"
[ "$cors_code" = "200" ] || fail cors_preflight
pass cors_preflight

frontend_code="$(curl -sS -o /dev/null -w '%{http_code}' "$FRONTEND_URL/")"
[ "$frontend_code" = "200" ] || fail frontend_root
route_code="$(curl -sS -o /dev/null -w '%{http_code}' "$FRONTEND_URL/dashboard")"
[ "$route_code" = "200" ] || fail frontend_spa_route
pass frontend

printf 'SMOKE_PASS\n'
