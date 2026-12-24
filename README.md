# ReconcileIQ

A MERN workspace for finding and resolving differences between two CSV datasets. Upload HR, inventory or student exports, map differently named columns, run a deterministic comparison, review discrepancies, record decisions, and export reports.

> All bundled data is fictional. Only CSV/TXT is supported; no Excel/PDF files.

## Features

- JWT cookie auth (plus Bearer support), bcrypt, Zod, Helmet, rate limiting, owner-scoped queries.
- Nine-step reconciliation wizard: name → A → B → preview → mapping → unique ID → rules → run → results.
- Column mapping (`Employee ID` ↔ `EMP_ID`), trim/case normalization, preserved original values.
- Six outcome categories: matched, field mismatch, missing in A, missing in B, duplicate identifier, invalid identifier.
- Discrepancy inbox with four statuses, notes, resolution reasons and immutable status history.
- Dashboard charts, paginated/sortable result tables, CSV/JSON exports and downloadable sample pairs.
- Light indigo business UI, deliberately distinct from DeployLens.

## Stack

React 18, Vite 6, Tailwind 3, React Router 6, Axios, React Hook Form, Lucide, Recharts / Express 4, Mongoose 8, Zod 3, csv-parse, multer (memory storage), JWT, bcryptjs, Helmet, express-rate-limit / Vitest + Supertest + mongodb-memory-server.

## Local setup

```powershell
cd ReconcileIQ
npm run install:all
copy .env.example backend\.env
# Edit backend\.env:
#   MONGODB_URI=mongodb://127.0.0.1:27017/reconcileiq
#   JWT_SECRET=<different long random string>
npm run dev:backend     # http://localhost:5002/api/health
npm run dev:frontend    # http://localhost:5174
```

Register, open **Sample datasets**, load a pair into the wizard, and run the comparison.

## Verify

```powershell
npm test                 # from ReconcileIQ\backend
npm run build            # from ReconcileIQ\frontend (or project root)
```

## Documentation

- [API reference](./docs/API.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Data model](./docs/DATA_MODEL.md)
- [Feature map](./docs/FEATURES.md)
- [User guide](./docs/USER_GUIDE.md)
- [Testing](./docs/TESTING.md)
- [Deployment](./docs/DEPLOYMENT.md)
- [Code0 tasks (pending)](./docs/CODE0_TASKS.md)
- [Interview guide](./docs/INTERVIEW_GUIDE.md)
- [Screenshot status](./docs/SCREENSHOTS.md)

## Limits

2 MB per file, 5,000 rows, 50 columns, CSV/TXT only. Files are parsed in memory; parsed rows are stored under the owner's account for reproducible reports. Excel/PDF, fuzzy matching and automatic resolution are out of scope.
