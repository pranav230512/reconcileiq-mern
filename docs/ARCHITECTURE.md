# ReconcileIQ architecture

## Layers

```
Browser (React/Vite)
  ├─ AuthContext → Axios (/api, withCredentials)
  ├─ Wizard/pages → UI components → csvPreview util
  └─ Tailwind design system
        ↓ Vite dev proxy / Vercel rewrite
Express app (src/app.js)
  ├─ Helmet, CORS credentials, JSON 3 MB, multer memory storage
  ├─ /api routes → rate limiters → protect
  ├─ controllers → Mongoose models
  └─ pure services (csvService, comparisonService, samples)
        ↓
MongoDB database: reconcileiq
```

## Data flow

1. Uploaded CSV buffers stay in `multer.memoryStorage()`; no disk write, so the design works on serverless platforms.
2. `csvService.parseCsvBuffer` normalizes headers, reports blank/duplicate headers and skips rows with the wrong column count. It enforces size/row/column limits.
3. The wizard preview is client-side only; the server parse is authoritative.
4. `createJob` suggests a mapping by normalized names and common synonyms, then stores parsed rows with `owner`.
5. `runJob` calls the pure `reconcile()` engine with mapping, unique field, compare fields and options. It deletes previous run artifacts, inserts new comparison results, and creates one discrepancy per field difference or missing/duplicate/invalid record.
6. `updateDiscrepancy` appends to embedded history and writes a separate `ResolutionLog`; snapshots are never modified.

## Comparison algorithm

- Build a `Map` per dataset keyed by the normalized identifier: O(n + m) instead of nested O(n × m) loops.
- Keep the first occurrence of a duplicate and report the rest explicitly.
- Compare selected fields using original strings plus normalized values; preserve both in results and exports.
- Compute summary counts from array lengths, so reports and dashboard totals come from the same definitions.

## Serverless design

`createApp()` has no `listen()`. `src/server.js` connects and listens locally; `backend/api/index.js` caches the MongoDB connection promise for warm invocations and delegates to the same Express app. Vercel rewrites `/api/*` to the function and all other paths to `index.html`.

## Security boundaries

- Owner filter on every job, result, discrepancy and log query.
- JWT httpOnly cookie (`secure` + `sameSite=none` in production), 7-day expiry.
- bcrypt cost 10, Zod input validation, Helmet headers, auth/work rate limiters.
- Uploaded files are limited by extension/MIME and size; formula-leading characters are escaped in CSV exports.

## Performance notes

Indexes cover `(owner, createdAt)`, `(job, category)` and discrepancy status. Result listing is paginated at 15–100 items. The engine is synchronous but bounded by the documented 5,000-row limit, typically completing in a few milliseconds.
