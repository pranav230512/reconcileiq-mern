# ReconcileIQ data model

All collections live in the `reconcileiq` database (`MONGODB_DB`). Every document is scoped by `owner`.

## `riq_users`

`name`, unique lowercase `email`, `passwordHash` (bcrypt, `select: false`), timestamps.

## `riq_jobs`

| Field | Type | Notes |
| --- | --- | --- |
| owner | ObjectId | Indexed. |
| name | String | Max 120. |
| status | String | `draft` until first run, then `completed`. |
| datasetA / datasetB | Object | `{ filename, headers[], rows[], warnings[], invalidRows }`. Rows are Mixed objects with a `__row` line number. |
| mapping | Map<String, String> | Dataset A field → Dataset B field. |
| uniqueField | String | Dataset A identifier field. |
| compareFields | String[] | Dataset A fields to compare. |
| options | Mixed | `trim`, `caseInsensitive`, `numericFields`, `exact`. |
| summary / meta | Mixed | Last run's counts and configuration. |
| durationMs | Number | Last run duration. |

## `riq_results`

| Field | Type | Notes |
| --- | --- | --- |
| owner / job | ObjectId | Indexed; `(job, category)` index. |
| category | String | `matched`, `field_mismatch`, `missing_in_a`, `missing_in_b`, `duplicate`, `invalid`. |
| identifier | String | Normalized ID, empty for invalid rows. |
| rowIndex | Number | Original CSV line. |
| originalA / originalB | Mixed | Unmodified row values. |
| differences | Array | `{ field, mappedField, valueA, valueB, normalizedA, normalizedB, outcome }`. |
| reason / dataset | String | For duplicate/invalid findings. |

## `riq_discrepancies`

| Field | Type | Notes |
| --- | --- | --- |
| owner / job / result | ObjectId | Indexed; result reference is always set. |
| category / identifier / field | String | Source finding. |
| valueA / valueB / normalizedA / normalizedB | String | Preserved comparison evidence. |
| status | String | `open`, `in_review`, `resolved`, `ignored`. |
| notes / resolutionReason | String | User-entered review data. |
| originalResultSnapshot | Mixed | Immutable copy of the original finding. |
| history | Array | `{ status, note, reason, changedAt, changedBy }`. |

## `riq_logs`

`owner`, `discrepancy`, `job`, `fromStatus`, `toStatus`, `note`, `reason`, `changedAt`. A separate append-only audit trail in addition to the embedded history.

## Relationships

```
User 1 ──── * Job 1 ──── * Result
                  ├────── * Discrepancy 1 ──── * Log
                  └────── summary/meta snapshot
```

Deleting a job removes results, discrepancies and logs in one controller action, all filtered by owner.
