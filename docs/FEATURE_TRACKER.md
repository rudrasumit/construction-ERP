# Feature tracker · 2026-12-15

Tested refers to the stated local path only. Implemented means available without full test coverage. In Progress indicates partial workflows. Not Started indicates planned work. Blocked requires an external prerequisite.

| Scope | Status | Evidence or gap |
|---|---|---|
| Demo stock, mobile navigation and project search | Tested | frontend.test.mjs |
| Company registration, session and organization checks | Tested | workspace.test.mjs |
| Saved project create, edit, archive and restore | Tested | workspace.test.mjs |
| Material lifecycle, duplicate and unit guards | Tested | workspace.test.mjs |
| Saved dashboard, site and status filters | Implemented | Manual multi-site verification pending |
| Catalogue stock levels and CSV | Implemented | Stock value and download tested, thresholds need more cases |
| Local request through payment | Tested | Single order and invoice path |
| Transfer and negative stock arithmetic | Tested | pilot.test.mjs |
| 1 Authentication | In Progress | Local roles and MongoDB site scope. MFA and invitations pending |
| 2 Super admin | Not Started | Subscription and suspension |
| 3 Company | In Progress | Owner display name, accent and branch directory. Branch allocation pending |
| 4 Users | In Progress | MongoDB site selection at member creation. Owner role changes on both stores revoke sessions and preserve site scope. Site reassignment pending |
| 5 Dashboard | In Progress | Site attendance and open item counts implemented. Date range and monthly trends available for attendance only |
| 6 Projects and sites | In Progress | Missing schedules, packages, handover |
| 7 Planning | In Progress | Timeline, one predecessor, progress history and overdue alerts. Calendar and resource planning pending |
| 8 BOQ | In Progress | Basic lines, no approval or revisions |
| 9 Materials | In Progress | Conversions, price history, import and QR pending |
| 10 Suppliers | In Progress | Contacts, searchable directory, quote lines, ordered value and approved dues |
| 11 Requisition | In Progress | Local approved PO lots reserved on request. Partial approval pending |
| 12 Procurement | In Progress | Automatic local allocation. Incoming and other sites still manual |
| 13 GRN | In Progress | Independent approval tested. Saved evidence pending |
| 14 Inventory | In Progress | Missing dispatch-level reconciliation and reversals |
| 15 Daily progress | In Progress | Basic register only |
| 16 Finance | In Progress | Limited matching, no period locks or tax |
| 17 Contractors | Not Started | Contracts and billing |
| 18 Workforce | In Progress | Attendance and duplicate protection tested. Owner and Accounts wage preview available. Payroll posting pending |
| 19 Equipment | In Progress | Register only |
| 20 Quality | In Progress | Pass, defect and corrective closure tested |
| 21 Safety | In Progress | Incidents and corrective closure tested |
| 22 Documents | In Progress | Metadata only |
| 23 Portals | Not Started | Client and supplier scope |
| 24 Analytics | In Progress | Review CSV, no scheduled exports |
| Express, Mongoose, JWT, refresh and logout | Tested | backend/tests/api.mjs |
| Site-limited reads and writes | Tested | Store account on one site, same company |
| MongoDB concurrent GRN and retry controls | Tested | Parallel receipts, duplicate key and negative issue |
| MongoDB browser workflow | Tested | Sign-in, saved project edit, reload and logout |
| SQLite migration | In Progress | Read-only preflight, no populated conversion tested |
| Mobile and offline | Not Started | Requires stable API |
| AI | Not Started | Unconfigured |
| Production rollout | Blocked | Security, recovery, UAT and explicit approval required |

Next increment: expand populated fixtures to posted orders, reversible migration, incoming allocation, transfer reconciliation and evidence storage. See PHASE2.md.

Sidebar register fix · Tested in registers.test.mjs via demo, SQLite and MongoDB. Finance, Workforce, Equipment, Documents and Reports accept entries. Documents store references only. Demo resets on reload.

### 15 December company settings

npm run lint and npm test passed. workspace.test.mjs checks SQLite branding isolation, duplicate branches, role permissions and stale changes. backend/tests/api.mjs covers MongoDB role replay, stale writes, cross-company denial, session revocation, site preservation and branch visibility. New settings forms still need targeted browser checks.

### 15 December local checks

npm run lint and npm test passed, including frontend, company and Mongo replica API/browser suites. checks.test.mjs covers inclusive attendance ranges, half days and monthly grouping, plus isolated populated SQLite preflight with a legacy pending order, missing owner, broken project link and fixture rollback. No live migration performed. Sidebar, overview cards and focus styling updated. New wage preview and visual styling still need targeted browser review.

### 15 December dashboard palette

Teal and amber navigation, illustrated dashboard heading and four colour-coded metrics. Reviewed practice dashboard in Edge at 1440 and 390 CSS pixels with no horizontal page overflow. Adjusted mobile crane placement. npm run lint and npm test passed including SQLite and MongoDB browser checks.

### Stock Management · 15 December

Practice supports new materials, opening balances and range changes until refresh. Owners can create catalogue entries and edit company-wide limits from Stock Management. Approved receipts still determine company incoming stock. npm run lint and npm test passed. frontend.test.mjs exercises mobile creation, duplicate rejection, invalid ranges and Normal → Reorder → Below minimum. workspace.test.mjs verifies the owner range form and site reorder status on SQLite. Mongo API and browser regression suites passed.
