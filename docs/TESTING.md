# Verification

Run npm.cmd run lint and npm.cmd test. The test script runs pilot.test.mjs, a Vite build and frontend.test.mjs in headless Edge. workspace.test.mjs uses the preview API in test mode with in-memory SQLite. It checks registration, project editing and archive, material lifecycle, invalid levels, duplicate codes, unit locks, Store restrictions, company isolation, purchase approval, partial receipt, duplicate rejection, billing and CSV download. A 360px viewport checks horizontal overflow.

The test command also runs backend/tests/api.mjs on an ephemeral single-member MongoDB replica and isolated browser preview. Run npm run build before standalone npm run test:api. Tests cover authentication, refresh, logout, site and tenant isolation, request replay, concurrent GRN posting, negative stock, project edits and reload.

Manual check: create two projects and sites, post different expenses, then select each site on Dashboard. Project budgets should remain full amounts while work costs change. Verify keyboard navigation and narrow screens.

Outstanding tests include sustained posting load, database restoration, full role matrix, mobile sync, load, security audit and client acceptance.

Inventory tests now cover pending GRN isolation, independent owner review, replay, two requests sharing 78 units, releasing reserved stock on rejection and preventing duplicate issues. Site tests cover attendance duplication, persistence, incident access across site boundaries and corrective closure.
