# Architecture and migration

The original adapter and migration sequence are retained below. The new parallel Express API and current constraints are described in [Phase 2](PHASE2.md).

React Router mounts MainLayout. The initial Read selects demo or company mode. Company routes share a versioned snapshot through props. Entry handles input, saving and inline errors. Features under src/features include the catalogue and filtered dashboard. The local Vite middleware calls backend/api.js, business.js and materials.js. src/pilot.js contains shared arithmetic invoked on the server for saved entries.

## Migration sequence

1. Retain root src and the lockfile while capturing the current test baseline. Back up local.sqlite offline before data conversion.
2. Extract the Express API behind /api/v1 and a development proxy. Keep the existing adapter while comparing authorization, responses and totals with fixtures.
3. Move the client, index, assets and Vite config into web in an isolated change. Move shared arithmetic into a shared package first. Update root scripts, paths and tests together.
4. Dry-run tenant-by-tenant imports into a MongoDB replica set. Match company IDs, documents, quantities, rates, dues and audit history. Test rollback on a disposable copy before cutover.
5. Keep original data read-only during verification. Roll back code and restore the verified snapshot if reconciliation fails. Avoid simultaneous writes to both stores.
