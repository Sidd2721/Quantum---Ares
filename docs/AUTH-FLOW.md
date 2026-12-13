# QUANTUM-ARES authentication flow

## State machine

```text
checking ──restore succeeds──> authenticated
checking ──no token/restore fails──> unauthenticated
unauthenticated ──login/register/guest──> submitting ──success──> authenticated
submitting ──request error──> error ──next attempt──> submitting
authenticated ──logout──> unauthenticated
authenticated ──refresh fails──> unauthenticated
```

`useAuth()` exposes `status`, `error`, `loading`, `user`, and the four actions. The existing `loading` value remains as a compatibility convenience and is true only during `checking` or `submitting`.

## Route behavior

- Public routes render without a session.
- `ProtectedLayout` waits for `checking` to finish before making a redirect decision.
- An unauthenticated protected request redirects to `/login` with the internal path/query in `location.state.from`.
- Login uses only an internal single-slash path as a return target; external URLs and protocol-relative values are rejected.
- Login, registration, and guest access all establish the same authenticated state. Guest accounts are marked disposable in storage and in the user object.
- Logout clears current and legacy token keys, broadcasts `qa-auth-changed`, and leaves the app in a deterministic unauthenticated state.

## Session synchronization

The auth hook listens to `qa-auth-changed`, `qa-auth-expired`, and relevant browser `storage` events. A refresh failure clears storage and emits `qa-auth-expired`, so multiple mounted hooks converge instead of holding stale identities.

## Verification checklist

- Direct visit to a protected route redirects to login and preserves the intended internal path.
- Login returns to the preserved route after a successful response.
- Registration and guest mode land in the dashboard and persist the user.
- Invalid login preserves the form values and exposes a recoverable error.
- Logout removes access and blocks protected routes on the next navigation.
- A refresh failure removes the session rather than looping.
- Offline/network errors name the failure without treating a guest workspace as a trusted account.
