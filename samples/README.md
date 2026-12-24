# ReconcileIQ sample CSV pairs

All names and domains are fictional. The same pairs are served by `/api/samples` and used by the integration tests.

| Pair | Files | Demonstrates |
| --- | --- | --- |
| Employee records | `employees_hr.csv`, `employees_payroll.csv` | `Employee ID` ↔ `EMP_ID`, `Department` ↔ `Team`, salary mismatch, missing E006/E008, duplicate E008. |
| Inventory records | `inventory_warehouse.csv`, `inventory_catalogue.csv` | `SKU` ↔ `Item Code`, leading zeros, whitespace, quantity mismatch, missing 0015/0017, duplicate 0017. |
| Student records | `students_enrollment.csv`, `students_exam.csv` | `RollNo` ↔ `ROLL_NO`, lowercase ID, email case difference, grade mismatch, missing S105/S106, duplicate S106. |

## Expected results with the bundled sample mapping hints

Computed with `trim: true`, `caseInsensitive: true` and the mapping shown in the table. The UI's upload wizard auto-suggests extra mappings (for example `Salary` and `Email`), so its exact counts may differ from these API-level sample hints.

| Pair | Matched | Field mismatch | Missing (A+B) | Duplicate |
| --- | ---: | ---: | ---: | ---: |
| Employees | 4 | 1 | 3 | 1 |
| Inventory | 3 | 1 | 2 | 1 |
| Students | 2 | 1 | 4 | 1 |

Load any pair from **Sample datasets → Load into wizard** in the UI; the mapping and unique field are supplied automatically.
