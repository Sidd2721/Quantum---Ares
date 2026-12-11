# Migration from `/api` to `/api/v1`

`/api/v1` is the canonical contract. The legacy `/api` routes remain for
compatibility during migration and are not being removed in this release.

## Client changes

1. Set `VITE_API_URL` to the backend origin, not to a route suffix.
2. Change auth calls to `/api/v1/auth/login`, `/register`, `/refresh`, and
   `/me`.
3. Change validation to `POST /api/v1/validate` with a multipart `file` or
   `demo` field. The immediate response is `{scan_id,status,message}`.
4. Poll `/api/v1/scans/{scan_id}/status` every two seconds until `complete` or
   `failed`, then fetch `/api/v1/scans/{scan_id}`.
5. Read snake_case result fields: `security_index`, `graph_json`, `findings`,
   `score_breakdown`, `risk_summary`, `ai_opinions`, and `auto_fix_patches`.
6. Use `/api/v1/reports/{id}/download`, `/api/v1/reports/verify`, and
   `/api/v1/reports/public-key` for signed report workflows.

## Behavioral differences

- Status values are exactly `pending`, `running`, `complete`, and `failed`.
- Foreign organization resources return 404 rather than 403.
- Invalid v1 requests use the `{error:{code,message}}` envelope.
- The upload limit is 10 MiB and accepted extensions are `.json`, `.yaml`,
  `.yml`, and `.tf`.
- `POST /api/v1/demo/{scenario}` is public and uses an internally generated
  demo identity; it does not return a reusable credential.

## Compatibility example

```typescript
const base = `${import.meta.env.VITE_API_URL}/api/v1`;
const queued = await fetch(`${base}/validate`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` },
  body: formData,
}).then((response) => response.json());

const status = await fetch(`${base}/scans/${queued.scan_id}/status`, {
  headers: { Authorization: `Bearer ${accessToken}` },
}).then((response) => response.json());
```

The generated source of truth is [`../openapi.json`](../openapi.json). Keep the
legacy adapter in place until all external clients have migrated and the next
version explicitly approves its removal.
