# Storage

[Phase 2](PHASE2.md) describes the current MongoDB implementation. The fully normalized schema below is a target.

Local SQLite lives at ~/.construct360/local.sqlite. companies(id, name, version, data) holds a JSON snapshot per company. users(email, salt, hash, role, company) references companies. sessions(key, email, expires) stores a digest and expiry. Emails are globally unique. Writes run under BEGIN IMMEDIATE with a version check.

Materials carry id, code, name, category, spec, unit, rate, min, reorder, max and active. Code and name uniqueness are validated within the company. Original Cement and Steel entries are resolved on read and persisted on the next write. Existing orders keep the posted material name and unit. A rate change does not reprice a PO. Integer quantities and whole INR are local limitations. Use integer paise and defined quantity scales before fractional posting.

## Proposed MongoDB design

Use organizationId, timestamps and lifecycle status on tenant records. Reference projectId and siteId on operational lines. Unique compound indexes should cover organization plus material code, document type and number, and request idempotency key. Index inventory by tenant, site, material and batch. Separate immutable movements, reservations, invoice allocations and audit events from balances. Validate tenant membership for every reference. Update balances, ledger and replay result in one replica-set transaction.
