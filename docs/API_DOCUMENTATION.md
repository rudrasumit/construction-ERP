# Local API

POST /api/workspace with application/json from the same localhost origin. The browser manages the HttpOnly session cookie. Read returns null when signed out or a snapshot with user, company, version, data and members. Register, Login and Logout change the session. Mutations include version and companyId as stale-view checks. Membership supplies the actual company scope. Successful calls return HTTP 200. Local validation and permission errors return HTTP 400 with an error string.

Example material action for an owner, using the current version and company ID from Read.

```json
{"action":"Material","companyId":1,"version":0,"code":"SND","name":"Sand","category":"Aggregate","spec":"Fine","unit":"m³","rate":1200,"min":2,"reorder":4,"max":15}
```

Supply id to edit. ToggleMaterial requires id. Request accepts site, work, name, materialId and qty. Legacy requests can still use material by exact name. See backend/business.js for the other action contracts. Refresh on a version conflict before deciding whether to retry.

The separate MongoDB API runs on port 5000. See [Phase 2](PHASE2.md) and [OpenAPI](http://localhost:5000/openapi.json).

## Tasks

MongoDB mode supports GET /api/v1/tasks and POST /api/v1/tasks. Task uses site, name, assignee (text), start and due (YYYY-MM-DD), priority (Normal, High, Urgent), dependency (none or a prior same-site task ID). TaskProgress uses id, progress and note. Both require version and Idempotency-Key. Only Owners create tasks. Owners and Store members can increase progress within scope. An unfinished predecessor prevents progress. SQLite accepts the same actions via the legacy adapter. Web requests include expectedUser as an additional stale-account check.
