/**
 * Serverless-safe CSV parsing. Buffers are parsed in memory — no disk storage.
 * Limits: 2 MB per file, 5000 rows, 50 columns.
 */
import { parse } from 'csv-parse/sync';

export const CSV_LIMITS = { maxBytes: 2 * 1024 * 1024, maxRows: 5000, maxColumns: 50 };

export class CsvError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

/**
 * Parse a CSV buffer into { headers, rows, warnings }.
 * Duplicate headers, missing headers, empty rows and invalid row lengths are handled explicitly.
 */
export function parseCsvBuffer(buffer, filename = 'dataset.csv', limits = CSV_LIMITS) {
  if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(String(buffer ?? ''), 'utf8');
  if (buffer.length === 0) throw new CsvError('File is empty');
  if (buffer.length > limits.maxBytes) throw new CsvError(`File exceeds the ${Math.round(limits.maxBytes / 1024 / 1024)} MB limit`, 413);

  let records;
  try {
    records = parse(buffer, {
      bom: true,
      skip_empty_lines: false,
      relax_column_count: true,
      relax_quotes: true,
      trim: false,
      columns: false,
      quote: '"',
      escape: '"',
    });
  } catch (err) {
    throw new CsvError(`Could not parse CSV: ${err.message}`);
  }
  if (records.length === 0) throw new CsvError('File contains no header row');

  const rawHeaders = records[0] || [];
  const warnings = [];
  const seen = new Set();
  const headers = rawHeaders.map((h, i) => {
    const name = String(h ?? '').trim();
    if (!name) { warnings.push(`Header ${i + 1} is empty — renamed to column_${i + 1}`); return `column_${i + 1}`; }
    if (seen.has(name)) { warnings.push(`Duplicate header "${name}" — renamed to "${name}_${i + 1}"`); return `${name}_${i + 1}`; }
    seen.add(name);
    return name;
  });

  const rows = [];
  let invalidRows = 0;
  for (let i = 1; i < records.length; i += 1) {
    const record = records[i];
    if (record.length === 1 && String(record[0] ?? '').trim() === '') continue; // empty row
    if (record.length !== headers.length) {
      invalidRows += 1;
      warnings.push(`Row ${i + 1} has ${record.length} columns instead of ${headers.length} — skipped`);
      continue;
    }
    const row = {};
    headers.forEach((h, c) => { row[h] = String(record[c] ?? ''); });
    row.__row = i + 1;
    rows.push(row);
    if (rows.length > limits.maxRows) throw new CsvError(`File exceeds the ${limits.maxRows} row limit`, 413);
  }
  if (headers.length > limits.maxColumns) throw new CsvError(`File exceeds the ${limits.maxColumns} column limit`, 413);
  if (rows.length === 0) throw new CsvError('File contains no data rows');

  return { filename, headers, rows, warnings, invalidRows, totalRows: rows.length };
}

/** First N rows for preview, with all original values preserved as strings. */
export function previewOf(dataset, count = 5) {
  return { headers: dataset.headers, rows: dataset.rows.slice(0, count), totalRows: dataset.rows.length, warnings: dataset.warnings, invalidRows: dataset.invalidRows };
}

export function formulaSafe(value) {
  const s = String(value ?? '');
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

/** Escape a value for CSV output and neutralise spreadsheet formula injection. */
export function csvCell(value) {
  const s = formulaSafe(value).replace(/"/g, '""');
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
}
