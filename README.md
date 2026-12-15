# Construct360 ERP

Build Smarter. Manage Better.

Local development workspace for project, material and procurement workflows. Use fictional data. The signed-out dashboard is a separate practice area.

## Start on Windows

Use Node 24.20 and npm. Run npm.cmd ci once on a fresh checkout.

```powershell
npm.cmd run dev
npm.cmd run lint
npm.cmd test
```

Open [Company](http://localhost:5173/company) to register. Microsoft Edge is required for browser tests. npm run dev starts both Vite (5173) and Express (5000). The existing SQLite adapter runs inside Vite. On Company, choose Switch to MongoDB for the new API. See [Phase 2 setup](docs/PHASE2.md). Static hosting alone cannot run company mode.

- [User manual](docs/USER_MANUAL.md) and [worked procurement example](WORKSPACE.md)
- [Scope](docs/PROJECT_BLUEPRINT.md), [tracker](docs/FEATURE_TRACKER.md), [roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE_SCHEMA.md), [API](docs/API_DOCUMENTATION.md)
- [Testing](docs/TESTING.md), [security](docs/SECURITY.md), [deployment](docs/DEPLOYMENT.md)
- [Changes](CHANGELOG.md)

Phase 1 keeps the existing source tree. Express and MongoDB run locally. Mobile and cloud services remain planned.
