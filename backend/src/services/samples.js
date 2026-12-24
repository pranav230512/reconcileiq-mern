/** Fictional sample dataset pairs. Each pair includes matches, mismatches, missing rows and duplicates. */
export const SAMPLES = [
  {
    id: 'employees',
    name: 'Employee records',
    description: 'HR system vs payroll export — different column names and case differences.',
    filenameA: 'employees_hr.csv',
    filenameB: 'employees_payroll.csv',
    mappingHints: { 'Employee ID': 'EMP_ID', 'Employee Name': 'Name', Department: 'Team' },
    uniqueField: 'Employee ID',
    datasetA: `Employee ID,Employee Name,Department,Salary
E001,Aarav Sharma,Engineering,75000
E002,Priya Nair,Operations,68000
E003,Rohan Gupta,Engineering,82000
E004,Meera Iyer,Human Resources,71000
E005,Vikram Rao,Finance,69000
E006,Sana Khan,Engineering,77000
E007,Arjun Patel,Operations,65000
`,
    datasetB: `EMP_ID,Name,Team,Salary
E002,Priya Nair,Operations,68000
E001,Aarav Sharma,Engineering,75000
E003,Rohan Gupta,Engineering,80000
E004,Meera Iyer,HR,71000
E005,Vikram Rao,Finance,69000
E008,Neha Singh,Finance,72000
E008,Neha Singh,Finance,72000
`,
  },
  {
    id: 'inventory',
    name: 'Inventory records',
    description: 'Warehouse system vs store catalogue — whitespace and numeric formatting differences.',
    filenameA: 'inventory_warehouse.csv',
    filenameB: 'inventory_catalogue.csv',
    mappingHints: { SKU: 'Item Code', 'Item Name': 'Product', Qty: 'Stock', Price: 'Cost' },
    uniqueField: 'SKU',
    datasetA: `SKU,Item Name,Qty,Price
0012,Notebook,120,15.50
0013,Desk Lamp,45,32.00
0014,Ergonomic Chair,18,210.00
0015,Monitor Stand,30,48.75
0016,USB Hub,75,19.99
`,
    datasetB: `Item Code,Product,Stock,Cost
0012, Notebook ,120,15.50
0013,Desk Lamp,40,32.00
0014,Ergonomic Chair,18,210.00
0016,USB Hub,75,19.99
0017,Cable Organiser,60,8.50
0017,Cable Organiser,60,8.50
`,
  },
  {
    id: 'students',
    name: 'Student records',
    description: 'Enrollment system vs exam portal — case differences and missing identifiers.',
    filenameA: 'students_enrollment.csv',
    filenameB: 'students_exam.csv',
    mappingHints: { RollNo: 'ROLL_NO', Student: 'Name', Class: 'Grade' },
    uniqueField: 'RollNo',
    datasetA: `RollNo,Student,Class,Email
S101,Ananya Deshkar,12,ananya@example.edu
S102,Kabir Malhotra,11,kabir@example.edu
S103,Ishita Verma,12,ishita@example.edu
S104,Dev Patel,11,dev@example.edu
S105,Tara Nair,12,tara@example.edu
`,
    datasetB: `ROLL_NO,Name,Grade,Email
s101,Ananya Deshkar,12,ananya@example.edu
S102,Kabir Malhotra,11,kabir@example.edu
S103,Ishita Verma,12,ishita@EXAMPLE.EDU
S104,Dev Patel,10,dev@example.edu
S106,Riya Bose,11,riya@example.edu
S106,Riya Bose,11,riya@example.edu
`,
  },
];

export const sampleList = () => SAMPLES.map(({ id, name, description, filenameA, filenameB }) => ({ id, name, description, filenameA, filenameB }));
