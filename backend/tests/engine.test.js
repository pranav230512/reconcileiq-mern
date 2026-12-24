import { describe, it, expect } from 'vitest';
import { parseCsvBuffer, csvCell, CsvError } from '../src/services/csvService.js';
import { reconcile, normalizeIdentifier, normalizeValue } from '../src/services/comparisonService.js';
import { SAMPLES } from '../src/services/samples.js';

const ds = (headers, rows) => ({ headers, rows: rows.map((r, i) => ({ ...Object.fromEntries(headers.map((h, c) => [h, r[c]])), __row: i + 2 })) });

describe('CSV parsing', () => {
  it('parses quoted fields, commas inside quotes and whitespace', () => {
    const csv = Buffer.from('ID,Name,Note\n1,"Aarav, Sharma","Hello ""world"""\n2,Priya, Fine \n');
    const p = parseCsvBuffer(csv);
    expect(p.rows[0].Name).toBe('Aarav, Sharma');
    expect(p.rows[0].Note).toBe('Hello "world"');
    expect(p.rows[1].Note).toBe(' Fine ');
  });
  it('rejects empty files and empty data', () => {
    expect(() => parseCsvBuffer(Buffer.from(''))).toThrow(/empty/i);
    expect(() => parseCsvBuffer(Buffer.from('ID,Name\n'))).toThrow(/no data rows/i);
  });
  it('renames duplicate/blank headers and reports invalid rows', () => {
    const p = parseCsvBuffer(Buffer.from('ID,ID,,Name\n1,2,3,Aarav\n4,5\n'));
    expect(p.headers).toEqual(['ID', 'ID_2', 'column_3', 'Name']);
    expect(p.warnings.some((w) => w.includes('Duplicate header'))).toBe(true);
    expect(p.invalidRows).toBe(1);
    expect(p.rows).toHaveLength(1);
  });
  it('skips empty rows', () => {
    const p = parseCsvBuffer(Buffer.from('ID,Name\n1,A\n\n2,B\n'));
    expect(p.rows).toHaveLength(2);
  });
  it('rejects unsupported oversized content', () => {
    const big = 'ID,Name\n' + '1,A\n'.repeat(5001);
    expect(() => parseCsvBuffer(Buffer.from(big))).toThrow(/row limit/i);
    expect(new CsvError('x').status).toBe(400);
  });
  it('escapes spreadsheet formula characters', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(csvCell('+cmd')).toBe("'+cmd");
    expect(csvCell('@evil')).toBe("'@evil");
    expect(csvCell('normal, value')).toBe('"normal, value"');
  });
});

describe('normalization', () => {
  it('trims and lowercases text when configured', () => {
    expect(normalizeValue('  Aarav  ', { trim: true, caseInsensitive: true })).toBe('aarav');
    expect(normalizeValue('  Aarav  ', { trim: false, caseInsensitive: false })).toBe('  Aarav  ');
  });
  it('preserves leading zeros unless numeric comparison is explicit', () => {
    expect(normalizeIdentifier('0012', 'SKU', { trim: true })).toBe('0012');
    expect(normalizeIdentifier('0012', 'SKU', { trim: true, numericFields: ['SKU'] })).toBe('12');
    expect(normalizeIdentifier('   ', 'SKU')).toBeNull();
  });
});

describe('comparison engine', () => {
  it('detects exact matches and field mismatches with original values', () => {
    const A = ds(['ID', 'Name'], [['1', 'Aarav'], ['2', 'Priya']]);
    const B = ds(['EMP_ID', 'Name'], [['1', 'AARAV'], ['2', 'Priya']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'EMP_ID', Name: 'Name' }, uniqueField: 'ID', compareFields: ['Name'], options: { trim: true, caseInsensitive: true } });
    expect(out.summary.matched).toBe(2);
    expect(out.summary.matchRate).toBe(100);
    const noCase = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'EMP_ID', Name: 'Name' }, uniqueField: 'ID', compareFields: ['Name'], options: { caseInsensitive: false } });
    expect(noCase.summary.fieldMismatch).toBe(1);
    expect(noCase.records.fieldMismatch[0].differences[0]).toMatchObject({ field: 'Name', valueA: 'Aarav', valueB: 'AARAV' });
  });
  it('detects whitespace normalization', () => {
    const A = ds(['SKU', 'Name'], [['0012', 'Notebook']]);
    const B = ds(['Item Code', 'Product'], [['0012', ' Notebook ']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { SKU: 'Item Code', Name: 'Product' }, uniqueField: 'SKU', compareFields: ['Name'] });
    expect(out.summary.matched).toBe(1);
  });
  it('reports missing records in both directions', () => {
    const A = ds(['ID', 'Name'], [['1', 'A'], ['2', 'B']]);
    const B = ds(['ID', 'Name'], [['2', 'B'], ['3', 'C']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'ID', Name: 'Name' }, uniqueField: 'ID', compareFields: ['Name'] });
    expect(out.summary.missingInB).toBe(1);
    expect(out.summary.missingInA).toBe(1);
  });
  it('does not overwrite duplicate identifiers', () => {
    const A = ds(['ID', 'Name'], [['1', 'A'], ['1', 'Duplicate']]);
    const B = ds(['ID', 'Name'], [['1', 'A']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'ID', Name: 'Name' }, uniqueField: 'ID', compareFields: ['Name'] });
    expect(out.summary.duplicateIdentifiers).toBe(1);
    expect(out.records.duplicates[0]).toMatchObject({ id: '1', dataset: 'A' });
    expect(out.summary.matched).toBe(1);
  });
  it('counts invalid identifiers separately', () => {
    const A = ds(['ID', 'Name'], [['', 'No ID']]);
    const B = ds(['ID', 'Name'], [['1', 'A']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'ID', Name: 'Name' }, uniqueField: 'ID', compareFields: ['Name'] });
    expect(out.summary.invalidIdentifiers).toBe(1);
  });
  it('returns 0 match rate instead of dividing by zero', () => {
    const A = ds(['ID'], [['1']]);
    const B = ds(['ID'], [['2']]);
    const out = reconcile({ datasetA: A, datasetB: B, mapping: { ID: 'ID' }, uniqueField: 'ID', compareFields: [] });
    expect(out.summary.eligiblePairs).toBe(0);
    expect(out.summary.matchRate).toBe(0);
  });
  it('works end-to-end with all three fictional sample pairs', () => {
    for (const s of SAMPLES) {
      const A = parseCsvBuffer(Buffer.from(s.datasetA));
      const B = parseCsvBuffer(Buffer.from(s.datasetB));
      const out = reconcile({ datasetA: A, datasetB: B, mapping: s.mappingHints, uniqueField: s.uniqueField, compareFields: Object.keys(s.mappingHints), options: { trim: true, caseInsensitive: true } });
      expect(out.summary.matched).toBeGreaterThan(0);
      expect(out.summary.fieldMismatch).toBeGreaterThan(0);
      expect(out.summary.missingInB + out.summary.missingInA).toBeGreaterThan(0);
      expect(out.summary.duplicateIdentifiers).toBeGreaterThan(0);
    }
  });
});
