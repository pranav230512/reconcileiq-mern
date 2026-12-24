# ReconcileIQ API reference

Base URL: `/api` (local: `http://localhost:5002/api`). Auth via `httpOnly` cookie `token` or `Authorization: Bearer <token>`. Protected routes return 401 unauthenticated and 404 for another user's resource.

## Public

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | `{ status:'ok', service:'reconcileiq', time }`. |
| POST | `/auth/register` | `{ name, email, password }` → 201 + user. |
| POST | `/auth/login` | `{ email, password }` → 200 + user. |
| POST | `/auth/logout` | Clears cookie. |

## Authenticated — account

| Method | Path | Body / notes |
| --- | --- | --- |
| GET | `/auth/me` | Current user. |
| PATCH | `/auth/profile` | `{ name }`. |
| PATCH | `/auth/password` | `{ currentPassword, newPassword }`. |

## Dashboard and samples

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/dashboard` | Counts, statuses, outcomes, history, recent jobs. |
| GET | `/samples` | Three sample pair descriptions. |
| GET | `/samples/:id` | Includes both CSV strings and suggested mapping. |
| GET | `/samples/:id/download/:side` | `side` is `a` or `b`; returns an attachment. |

IDs: `employees`, `inventory`, `students`.

## Reconciliations

### Create

`POST /reconciliations` — multipart/form-data with `fileA`, `fileB` and optional `name`. Only `.csv`/`.txt`, max 2 MB each.

Alternative JSON body:

```json
{
  "name": "HR vs Payroll",
  "datasetA": { "filename": "a.csv", "headers": ["ID", "Name"], "rows": [{ "ID": "1", "Name": "Aarav" }] },
  "datasetB": { "filename": "b.csv", "headers": ["EMP_ID", "Name"], "rows": [{ "EMP_ID": "1", "Name": "Aarav" }] },
  "mapping": { "ID": "EMP_ID", "Name": "Name" },
  "uniqueField": "ID",
  "compareFields": ["Name"],
  "options": { "trim": true, "caseInsensitive": true, "numericFields": [] }
}
```

Response: `{ job, previews: { A, B }, suggestion: { mapping, uniqueField, compareFields } }`. Status starts `draft`.

### Other job routes

| Method | Path | Query / body |
| --- | --- | --- |
| GET | `/reconciliations` | `q`, `from`, `to`; returns jobs plus unresolved counts. |
| GET | `/reconciliations/:id` | Job + five-row previews. |
| DELETE | `/reconciliations/:id` | Cascades results, discrepancies and logs. |
| POST | `/reconciliations/:id/run` | Optional overrides: `mapping`, `uniqueField`, `compareFields`, `options`, `datasetA`, `datasetB`. Re-running replaces prior artifacts. |
| GET | `/reconciliations/:id/results` | `category`, `q`, `page`, `limit`, `sort` (`createdAt`\|`identifier`\|`category`), `order`. |
| GET | `/reconciliations/:id/summary` | Summary, meta, status and discrepancy status counts. |
| GET | `/reconciliations/:id/export?type=full\|discrepancies\|summary` | CSV or JSON attachment. |
| GET | `/reconciliations/:id/discrepancies` | `status`, `page`, `limit`. |

### Run response (excerpt)

```json
{
  "summary": {
    "recordCountA": 7, "recordCountB": 7, "matched": 3, "fieldMismatch": 3,
    "missingInA": 1, "missingInB": 1, "duplicateIdentifiers": 1,
    "invalidIdentifiers": 0, "eligiblePairs": 6, "matchRate": 50, "durationMs": 2
  },
  "discrepancyCount": 5
}
```

## Discrepancies

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/discrepancies` | Account-wide inbox; `status`, `job`, `q`, `page`, `limit`. |
| GET | `/discrepancies/:id` | One discrepancy with original snapshot. |
| PATCH | `/discrepancies/:id` | `{ status?, notes?, resolutionReason? }`; appends history + log. |
| GET | `/discrepancies/:id/history` | `{ embeddedHistory, logs, originalResultSnapshot }`. |

Statuses: `open`, `in_review`, `resolved`, `ignored`.

## Counting rules

- `recordCountA/B`: all non-empty parsed rows, including duplicates and invalid IDs.
- `matched + fieldMismatch`: eligible unique identifier pairs only.
- `missingInA/B`: unique identifiers present in only one dataset.
- `duplicateIdentifiers`: identifiers appearing more than once in either dataset; first occurrence is kept and the rest reported.
- `invalidIdentifiers`: rows with an empty/non-numeric identifier when numeric comparison is selected.
- `matchRate = matched / (matched + fieldMismatch) × 100`; `0` when there are no eligible pairs.
- Original values are preserved; normalization (trim/case/numeric) affects comparison only.

## Error shape and limits

```json
{ "message": "Validation failed", "details": [{ "field": "uniqueField", "message": "Required" }] }
```

30 auth attempts / 15 min, 15 job operations / min, 2 MB upload, 5,000 rows, 50 columns, 3 MB JSON body.
