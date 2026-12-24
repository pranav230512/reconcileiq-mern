# ReconcileIQ testing

## Commands

```powershell
cd backend
npm test
npm run test:watch

cd ../frontend
npm run build
```

## Test files

### `tests/engine.test.js` (15 tests)

- CSV: quoted commas, escaped quotes, whitespace preservation, empty files, no data rows, duplicate/blank header renaming, invalid row length, blank row skipping, row limit, formula escaping.
- Normalization: trim/case toggles, leading-zero preservation, explicit numeric IDs, empty ID rejection.
- Comparison: exact matches, field mismatches with original values, case sensitivity toggle, whitespace normalization, missing records both directions, duplicate handling, invalid IDs, zero-eligible-pair division guard, all three sample pairs end-to-end.

### `tests/api.test.js` (4 integration tests)

Using Supertest + `mongodb-memory-server`:

1. Health, register, login, `me`, password validation, password change, logout.
2. Unauthorized access 401; cross-account job read/delete 404.
3. Invalid upload type and empty CSV return 400.
4. Full workflow: multipart upload → previews → run → results → discrepancies → patch → history → summary → exports → dashboard → samples → delete.

## Latest local result

```text
Test Files  2 passed (2)
Tests       19 passed (19)
```

On the first run, `mongodb-memory-server` downloads the MongoDB binary (~600 MB); later runs start in about 20 seconds. `hookTimeout` is set to 240000 ms so slow/cold machines do not time out. Avoid running multiple test suites and Vite builds simultaneously on a cold cache.

## Notable bugs caught and fixed

- `multer.fields()` returns arrays; reading `.buffer` from the array produced an "empty file" error. Now the first file object is used.
- Multer/file-filter errors returned 500; the error handler now maps them to 400.
- Discrepancy `result` references were looked up by identifier only; they now use `(category, identifier, rowIndex)` via a Map.
- A wizard state-closure bug blocked advancing after job creation; `createJob()` now returns the created job directly.

## Manual verification checklist

- [ ] Load `employees` sample via the API hints and confirm 4 matches, 1 field mismatch, 3 missing records, 1 duplicate. The UI wizard auto-maps more columns, so its counts can differ.
- [ ] Resolve a discrepancy and confirm history shows the transition.
- [ ] Export CSV and confirm `=`, `+`, `@` values are escaped.
- [ ] Register a second user and confirm the first user's jobs are invisible.
