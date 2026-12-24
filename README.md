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

AI Development Experience — Code0
OpenCode assisted the initial implementation of ReconcileIQ. Code0 was subsequently used in a source-based architecture review. The following three development activities were covered in the supplied review session; they are not presented as three separate sessions.
| Activity | How Code0 helped | Outcome and verification status |
|---|---|---|
| Frontend/backend architecture and API configuration | Reviewed the Axios client, Express application and middleware. Referenced `frontend/src/services/api.js:1-2`, `backend/src/middleware/errors.js:1-12`, `backend/src/app.js:8-20`, and `backend/src/server.js`. | Proposed configurable API base URLs and clearer error handling. These are maintainability recommendations; relative `/api` is valid for same-origin deployments. No refactor is claimed. |
| CSV parsing and reconciliation validation | Compared `frontend/src/utils/csvPreview.js:2-21` with `backend/src/services/csvService.js:17-70`. Reviewed mapping suggestions in `backend/src/controllers/jobController.js:51`. | Identified potential preview/server inconsistencies, duplicate-header behavior and incorrect identifier suggestions. Proposed explicit validation of selected columns against both datasets. These risks need fixture-based verification before being labeled defects. |
| Authentication, persistence and large-list UX | Reviewed `frontend/src/context/AuthContext.jsx:5-22`, `frontend/src/pages/Discrepancies.jsx:16-20`, `backend/src/models/index.js:60-85`, and the job deletion workflow. | Suggested evaluating session-expiry UX, discrepancy pagination, evidence/history separation, and recoverable deletion. These are design trade-offs; adoption should depend on requirements, query patterns and tests. |



Independent verification and testing
The available Code0 transcript documents source reads and recommendations, not an independently verified test run. Several shell commands returned nonzero exit codes; the review continued through file-reading tools. The implementation agent separately reported 19/19 automated tests passing and a local production build succeeding. Raw test logs and independent confirmation were not supplied for this summary.

I would verify the CSV recommendations with fixtures containing quoted commas, duplicate headers, missing keys, duplicate identifiers, and absent mapped columns; confirm authentication expiry behavior against actual API responses; and evaluate pagination/deletion using representative datasets. Code0 suggestions should not be adopted blindly. No changes were made during the supplied review and no implemented fixes are claimed.
Known limitations
The repository is the primary submission artifact. A hosted full-stack deployment has not been verified. Additional Code0 sessions were reported by the candidate's collaborator but their transcripts and outcomes are unavailable for this summary.
