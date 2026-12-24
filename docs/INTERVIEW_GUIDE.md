# ReconcileIQ interview guide

## 60-second pitch

"ReconcileIQ compares two CSV datasets through a guided mapping wizard. It supports differently named columns, trims and case-folds values where configured, and reports matches, field mismatches, missing records, duplicates and invalid identifiers. Every mismatch becomes a discrepancy with notes and a status history, while original values and a snapshot stay unchanged. Results feed a dashboard and CSV/JSON exports."

## Likely questions

**Why a Map-based comparison?**  
One index per dataset gives O(n + m) lookup instead of nested O(n × m) loops. Duplicates are explicit so the first record is never silently overwritten.

**Why keep normalized and original values?**  
Normalization is needed for fair comparison (`E001` vs `e001`), but reviewers need to see exactly what each source file contained and why a difference was flagged.

**How is match rate defined?**  
Matched divided by matched plus field mismatches over eligible unique pairs. Missing and duplicate rows are reported separately so they cannot inflate the rate. Zero eligible pairs gives 0, never NaN.

**Why memory storage for uploads?**  
Vercel has no persistent writable disk. Buffers are parsed in memory and only parsed rows are persisted under the owner's account.

**What prevents spreadsheet formula injection?**  
CSV export prefixes values beginning with `=`, `+`, `-`, `@`, tab or CR with an apostrophe and writes a UTF-8 BOM.

**How do you keep resolution auditable?**  
Each status change appends to embedded history and to a separate `ResolutionLog`. The original result snapshot is immutable, so resolving a discrepancy never alters the comparison evidence.

**What is out of scope?**  
Excel/PDF parsing, fuzzy matching, external system sync and automatic decisions. The tool supports human review, not autonomous resolution.

## Live demo script

1. Register a new account.
2. Load the `employees` sample into the wizard.
3. Show `Employee ID → EMP_ID` mapping.
4. Run and show summary: matches, mismatches, missing rows, duplicate.
5. Open a field mismatch and compare original values.
6. Resolve it with a note and show history.
7. Show dashboard charts and export CSV.
8. Log in as a second user to prove data isolation.

## Architecture soundbite

"React calls `/api`; Express validates with Zod and owner-scopes every Mongoose query. Pure services parse CSV and reconcile records. The same Express app runs locally and as a Vercel function, with a cached MongoDB connection for warm invocations."
