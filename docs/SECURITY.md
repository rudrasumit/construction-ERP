# Security boundary

The following limits describe the SQLite adapter. For MongoDB permissions and session boundaries see [Phase 2](PHASE2.md).

Use localhost and synthetic data only. Current controls include scrypt, random session cookies, server-side expiry, origin checks, a shared local authentication attempt limit, organization scope, action checks and versioned SQLite writes. Owner manages materials. All company members can read all company records. Store can request materials. The server rejects inactive items on new requests.

No per-site read restrictions, invitation delivery, MFA, password recovery, secure uploads, production TLS, full transaction idempotency or independent security review yet. The shared local limiter is unsuitable for a public service. Keep the database and environment files outside the repository. Never use real customer credentials during testing.
