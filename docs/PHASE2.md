# Phase 2 · Local Express and MongoDB

Run npm.cmd ci on a fresh checkout using Node 24.20. Run npm.cmd run dev once from the root. If a server is already running, use its URL instead. Separate terminals can use npm.cmd run dev:web and npm.cmd run dev:backend. The first local replica start downloads MongoDB 8.0.12 into the user cache. Allow space for the download, extraction and database. Keep ports 5173, 5000 and 27017 available.

- [Company login](http://localhost:5173/company)
- [API health](http://localhost:5000/api/v1/health)
- [Swagger](http://localhost:5000/api-docs/)
- [OpenAPI JSON](http://localhost:5000/openapi.json)

## Use

Company page par Switch to MongoDB choose karein. New company se fictional account banayein. Existing SQLite accounts alag hain. Projects mein site create karein. Company mein Store, Viewer ya Accounts member ke liye ek site select kar sakte hain. Owner ko All sites chahiye. Sign out karke database switch karein. Same browser mein database switch ke baad purane tabs reload karein.

## Local boundaries

Without backend/.env the API uses a persistent single-member replica in ~/.construct360/mongo on loopback. The local replica has no database authentication. Use a trusted single-user development machine with fictional data. Do not expose the ports. Optional MONGODB_URI must point to a dedicated authorized replica or sharded development database. Use backend/.env.example for names only. Never commit secrets. A random signing key is generated at startup unless JWT_SECRET is set. Access JWTs expire after 15 minutes. Refresh cookies rotate against a hashed session record with an eight-hour absolute lifetime. Local cookies use HttpOnly and SameSite Strict. HTTPS and Secure cookies remain required for deployment.

Mongoose stores organizations, users, login sessions, replay keys and tenant records. A record has a tenant, kind, stable key and value. The company version serializes concurrent updates. Each write runs inside a transaction. The adapter currently reads the tenant snapshot before projecting the authorized result. Per-module schemas and scoped database queries are still needed at scale.

Site-limited members can see only the assigned site and its project, including the project budget. Materials and suppliers are company-wide. Cross-site orders and transfers require an unrestricted operator. Site assignment is set at member creation. Audit and user lists are limited for scoped users. Four roles are available. This is not a complete permission matrix.

## API conventions

Use same-origin /api/v1 through Vite. POST JSON to auth/register with company, email and password or auth/login with email and password. GET workspace returns version, user, members and data. POST auth/refresh or auth/logout with an empty JSON object. Other POST calls require an Idempotency-Key header (8–100 letters, digits, hyphens or underscores), action and current version. The server derives company membership from the session. A repeated identical business write returns the current snapshot without reapplying the action. Member retries return conflict. Stale writes return 409. List queries support page, limit, q and sort. See src/workspaceApi.js for the resource map and backend/tests/api.mjs for executable examples.

## Migration and tests

npm.cmd run migration:check reads the existing SQLite file without modifying it. This checks selected relations, stock balances and database integrity. A clean empty file does not validate a populated migration. No accounts or history are copied. Keep both databases separate until a populated restore and reconciliation test succeeds. npm.cmd test runs the SQLite and MongoDB paths against disposable stores. Never use the live company database as a test fixture.
