# ReconcileIQ user guide

## Quick demo

1. Open `http://localhost:5174/register` and create an account.
2. Go to **Sample datasets** and choose **Employee records → Load into wizard**.
3. Step through the wizard; the sample supplies both CSVs and suggested mapping.
4. On **Map columns**, confirm `Employee ID → EMP_ID`, `Employee Name → Name`, `Department → Team`.
5. On **Unique ID**, keep `Employee ID`.
6. On **Rules**, keep the default fields and normalization, then **Run reconciliation**.
7. Open **View full report**, filter to **Field mismatch**, choose **Compare** on a row.
8. Go to **Discrepancies**, open one, set status `resolved`, add notes, and inspect history.
9. Export Full CSV and Summary JSON.

## Uploading your own files

Supported: UTF-8 `.csv` or `.txt`, comma-separated, max 2 MB / 5,000 rows / 50 columns. You may also paste CSV text in step 2 or 3. Files are parsed in memory; parsed rows are stored so the report can be reproduced.

## Mapping tips

- Column names may differ: `SKU` ↔ `Item Code`, `RollNo` ↔ `ROLL_NO`.
- The unique identifier must be mapped in both datasets.
- Duplicate identifiers are reported, never silently overwritten.
- Rows with blank identifiers are reported as invalid.

## Normalization tips

- Trim and case-insensitive comparison are on by default, so `E001` and `e001` match and ` Notebook ` equals `Notebook`.
- Original values stay visible in reports even when normalized values match.
- Leading zeros such as `0012` are preserved as text. Numeric comparison must be explicitly enabled via API `options.numericFields`.

## Understanding match rate

`matchRate = matched / (matched + fieldMismatch) × 100`, counting eligible unique pairs only. Missing and duplicate rows are reported separately and do not inflate the denominator. With no eligible pairs the rate is `0`.

## Troubleshooting

- **Invalid upload type** — only CSV/TXT; convert Excel files first.
- **Too many rows/columns** — split the dataset under the documented limits.
- **No discrepancies** — check that you mapped and compared at least one differing field.
- **401 after refresh** — sign in again; the cookie expires after 7 days.
