# Screenshots — ReconcileIQ

These are genuine captures of the running ReconcileIQ app, taken with headless Google Chrome at 1440×900 against the real Express API and Vite dev server. A temporary in-memory MongoDB instance was seeded via the API with a fictional user (`demo@reconcileiq.invalid`), an uploaded `employees_hr.csv` / `employees_payroll.csv` job, a completed reconciliation and one resolved discrepancy. No real data was used.

| File | Caption |
| --- | --- |
| [01-dashboard.png](./screenshots/01-dashboard.png) | Overview with record counts, outcome charts, resolution progress and recent job. |
| [02-job-report.png](./screenshots/02-job-report.png) | Completed job report with summary cards, configuration and filterable records. |
| [03-discrepancies.png](./screenshots/03-discrepancies.png) | Discrepancy inbox with statuses, identifiers and review actions. |
| [04-samples.png](./screenshots/04-samples.png) | Sample dataset gallery with download and load-into-wizard actions. |

## Capture conditions

- API: `node src/server.js` backed by `mongodb-memory-server`.
- Frontend: Vite dev server on `http://localhost:5174` with `/api` proxy.
- Browser: Chrome headless, authenticated with the app's `httpOnly` JWT cookie.
- Data: fictional employee records from `samples/`.

These screenshots verify the local running app. They are **not** evidence of a live Vercel deployment or Code0 execution.
