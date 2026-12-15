# Deployment boundary

Local only. See [Phase 2](PHASE2.md) for Express startup and MongoDB data paths. Run npm.cmd run dev and use the URL printed by Vite. The default is http://localhost:5173. npm.cmd run build produces dist. Use npm.cmd run preview to serve the build locally with the API. Preview outside test mode shares the local database.

Before rollout provision a separate API, private replica set and object storage, HTTPS, secrets management, monitoring, backups, recovery tests and deployment rollback. Verify access isolation, stock reconciliation, financial totals and user acceptance. No cloud services have been provisioned.
