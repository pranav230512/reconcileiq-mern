# ReconcileIQ feature map

| Module | UI route | Backend capability | Test evidence |
| --- | --- | --- | --- |
| Auth | `/login`, `/register` | Register, login, logout, profile, password | Auth integration test |
| Dashboard | `/dashboard` | Aggregates from jobs/discrepancies | Workflow test assertions |
| Wizard | `/reconcile` | Upload/preview/map/configure/run in nine steps | Create + run assertions |
| Jobs | `/jobs` | Search by name, date range, export, delete | List/delete assertions |
| Results | `/jobs/:id` | Filter by category, search ID, sort, paginate, compare modal | Results assertions |
| Discrepancies | `/discrepancies` | Status inbox, detail modal, history, resolve | Patch + history assertions |
| Samples | `/samples` | Three fictional CSV pairs and downloads | Sample assertions |
| Settings | `/settings` | Profile and password | Auth test |
| Help | `/help` | Limits, mapping, counting rules, privacy | Manual UI |
| 404 | `*` | Friendly fallback | Manual UI |

## Outcome categories

`matched`, `field_mismatch`, `missing_in_a`, `missing_in_b`, `duplicate`, `invalid`. Each is stored both as a `ComparisonResult` and reflected in the job summary. Field differences and non-match categories also become `Discrepancy` documents.

## Normalization

Enabled by default: trim whitespace and case-insensitive text comparison. Numeric comparison for selected fields is available through `options.numericFields`; leading zeros are otherwise preserved as text. Original A/B values always remain in the result and export.

## Export safety

- `type=full` → all results as CSV.
- `type=discrepancies` → non-matched results as CSV.
- `type=summary` → job metadata and summary as JSON.
- Values beginning with `=`, `+`, `-`, `@`, tab or CR are prefixed with `'` to reduce spreadsheet formula injection. A UTF-8 BOM improves Excel opening.
