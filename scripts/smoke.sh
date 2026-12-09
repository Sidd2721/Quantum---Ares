#!/usr/bin/env bash
set -u

BASE_API_URL="${1:?usage: scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>}"
FRONTEND_URL="${2:?usage: scripts/smoke.sh <BASE_API_URL> <FRONTEND_URL>}"
BASE_API_URL="${BASE_API_URL%/}"
FRONTEND_URL="${FRONTEND_URL%/}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
PYTHON_BIN="${PYTHON_BIN:-python}"

pass() { printf 'PASS %s\n' "$1"; }
fail() { printf 'FAIL %s\n' "$1" >&2; exit 1; }
json_field() { "$PYTHON_BIN" -c 'import json,sys; value=json.load(sys.stdin); print(value[sys.argv[1]])' "$1"; }

health="$(curl -fsS "$BASE_API_URL/health")" || fail health
printf '%s' "$health" | "$PYTHON_BIN" -c 'import json,sys; d=json.load(sys.stdin); assert d.get("status")=="ok" and d.get("db")=="ok" and d.get("version")' || fail health_payload
pass health

login="$(curl -fsS -X POST "$BASE_API_URL/api/auth/login" -H 'Content-Type: application/json' -d '{"email":"admin@bank.com","password":"password"}')" || fail login
TOKEN="$(printf '%s' "$login" | json_field accessToken)" || fail login_token
pass login

scan="$(curl -fsS -X POST "$BASE_API_URL/api/validate?demo=bank.json" -H "Authorization: Bearer $TOKEN")" || fail demo_validate
SESSION_ID="$(printf '%s' "$scan" | json_field sessionId)" || fail session_id
pass demo_validate

curl -fsS "$BASE_API_URL/api/sessions" -H "Authorization: Bearer $TOKEN" >/dev/null || fail sessions
pass sessions

curl -fsS -X POST "$BASE_API_URL/api/whatif" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"session_id\":\"$SESSION_ID\",\"fixes\":[\"FIX-Q-CRYPTO\"]}" >/dev/null || fail whatif
pass whatif

report="$(curl -fsS -X POST "$BASE_API_URL/api/reports" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"session_id\":\"$SESSION_ID\"}")" || fail report
REPORT_ID="$(printf '%s' "$report" | json_field report_id)" || fail report_id
curl -fsS "$BASE_API_URL/api/reports/$REPORT_ID/download" -H "Authorization: Bearer $TOKEN" -o "$TMP_DIR/report.pdf" || fail pdf_download
head -c 4 "$TMP_DIR/report.pdf" | grep -q '%PDF' || fail pdf_magic
pass pdf

curl -fsS -X POST "$BASE_API_URL/api/verify" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"report_id\":\"$REPORT_ID\"}" | grep -q '"valid":true' || fail verify
pass verify

cors_code="$(curl -sS -o /dev/null -w '%{http_code}' -X OPTIONS "$BASE_API_URL/api/health" -H "Origin: $FRONTEND_URL" -H 'Access-Control-Request-Method: GET')"
[ "$cors_code" = "200" ] || fail cors_preflight
pass cors_preflight

frontend_code="$(curl -sS -o /dev/null -w '%{http_code}' "$FRONTEND_URL/")"
[ "$frontend_code" = "200" ] || fail frontend_root
route_code="$(curl -sS -o /dev/null -w '%{http_code}' "$FRONTEND_URL/dashboard")"
[ "$route_code" = "200" ] || fail frontend_spa_route
pass frontend

printf 'SMOKE_PASS\n'
