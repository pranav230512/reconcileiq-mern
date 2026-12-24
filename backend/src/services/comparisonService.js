/**
 * ReconcileIQ record comparison engine — pure, reusable and independently testable.
 * Uses keyed Maps (O(n+m)) rather than nested loops.
 *
 * COUNTING RULES (also documented in docs/ARCHITECTURE.md):
 * - recordCountA/B = every non-empty parsed data row, including duplicates/invalid IDs.
 * - matched + fieldMismatch = eligible unique record pairs (one per normalized identifier).
 * - missingInA/B = unique identifiers present in only one dataset.
 * - duplicateIdentifiers = number of identifiers appearing more than once in either dataset.
 * - invalidIdentifiers = number of rows whose identifier is empty after validation.
 * - matchRate = matched / (matched + fieldMismatch) * 100, or 0 when no eligible pairs.
 */

export const DEFAULT_OPTIONS = { trim: true, caseInsensitive: true, numericFields: [], exact: false };

export function normalizeValue(value, { trim = true, caseInsensitive = true } = {}) {
  let v = String(value ?? '');
  if (trim) v = v.trim();
  if (caseInsensitive) v = v.toLowerCase();
  return v;
}

export function normalizeIdentifier(value, field, options = DEFAULT_OPTIONS) {
  let v = String(value ?? '');
  if (options.trim !== false) v = v.trim();
  // Leading zeros are preserved unless the user explicitly chose numeric comparison for this field.
  if ((options.numericFields || []).includes(field)) {
    if (v === '' || Number.isNaN(Number(v))) return null;
    v = String(Number(v));
  }
  return v === '' ? null : v;
}

function buildIndex(rows, idField, options) {
  const index = new Map();
  const duplicates = [];
  const invalid = [];
  for (const row of rows) {
    const raw = row[idField];
    const id = normalizeIdentifier(raw, idField, options);
    if (id === null) { invalid.push({ row: row.__row, raw: raw ?? '', reason: 'empty or non-numeric identifier' }); continue; }
    if (index.has(id)) { duplicates.push({ id, row: row.__row, raw: raw ?? '' }); continue; }
    // Store original strings alongside comparison data; never overwrite duplicates silently.
    index.set(id, { id, row, original: { ...row }, duplicateCount: 1 });
  }
  return { index, duplicates, invalid };
}

/**
 * Compare two parsed datasets.
 * @param {Object} input
 * @param {Object} input.datasetA parsed dataset { headers, rows }
 * @param {Object} input.datasetB parsed dataset
 * @param {Object} input.mapping map of dataset A field -> dataset B field
 * @param {string} input.uniqueField dataset A field used as the identifier
 * @param {string[]} input.compareFields dataset A fields to compare
 * @param {Object} input.options normalization options
 */
export function reconcile({ datasetA, datasetB, mapping = {}, uniqueField, compareFields = [], options = DEFAULT_OPTIONS } = {}) {
  const started = Date.now();
  if (!datasetA || !datasetB) throw new Error('Both datasets are required');
  if (!uniqueField || !datasetA.headers.includes(uniqueField)) throw new Error('Select a valid unique identifier from Dataset A');
  const mappedUnique = mapping[uniqueField];
  if (!mappedUnique || !datasetB.headers.includes(mappedUnique)) throw new Error('Map the unique identifier to a valid Dataset B column');

  const fields = compareFields.filter((f) => datasetA.headers.includes(f) && mapping[f] && datasetB.headers.includes(mapping[f]));
  const opts = { ...DEFAULT_OPTIONS, ...(options || {}) };
  const a = buildIndex(datasetA.rows, uniqueField, opts);
  const b = buildIndex(datasetB.rows, mappedUnique, opts);

  const matched = [], fieldMismatch = [], missingInA = [], missingInB = [];
  for (const [id, left] of a.index) {
    const right = b.index.get(id);
    if (!right) { missingInB.push({ id, row: left.row.__row, original: left.original }); continue; }
    const differences = [];
    for (const field of fields) {
      const other = mapping[field];
      const valueA = String(left.original[field] ?? '');
      const valueB = String(right.original[other] ?? '');
      const numeric = (opts.numericFields || []).includes(field);
      const normalizedA = numeric && valueA.trim() !== '' && !Number.isNaN(Number(valueA)) ? String(Number(valueA)) : normalizeValue(valueA, opts);
      const normalizedB = numeric && valueB.trim() !== '' && !Number.isNaN(Number(valueB)) ? String(Number(valueB)) : normalizeValue(valueB, opts);
      if (normalizedA !== normalizedB) {
        differences.push({ field, mappedField: other, valueA, valueB, normalizedA, normalizedB, outcome: 'mismatch' });
      }
    }
    const record = { id, rowA: left.row.__row, rowB: right.row.__row, originalA: left.original, originalB: right.original, differences };
    if (differences.length === 0) matched.push(record); else fieldMismatch.push(record);
  }
  for (const [id, right] of b.index) {
    if (!a.index.has(id)) missingInA.push({ id, row: right.row.__row, original: right.original });
  }

  const eligiblePairs = matched.length + fieldMismatch.length;
  const allDuplicates = [
    ...a.duplicates.map((d) => ({ ...d, dataset: 'A' })),
    ...b.duplicates.map((d) => ({ ...d, dataset: 'B' })),
  ];
  const allInvalid = [
    ...a.invalid.map((d) => ({ ...d, dataset: 'A' })),
    ...b.invalid.map((d) => ({ ...d, dataset: 'B' })),
  ];

  return {
    summary: {
      recordCountA: datasetA.rows.length,
      recordCountB: datasetB.rows.length,
      matched: matched.length,
      fieldMismatch: fieldMismatch.length,
      missingInA: missingInA.length,
      missingInB: missingInB.length,
      duplicateIdentifiers: allDuplicates.length,
      invalidIdentifiers: allInvalid.length,
      eligiblePairs,
      matchRate: eligiblePairs === 0 ? 0 : Math.round((matched.length / eligiblePairs) * 1000) / 10,
      durationMs: Date.now() - started,
    },
    records: { matched, fieldMismatch, missingInA, missingInB, duplicates: allDuplicates, invalid: allInvalid },
    meta: { uniqueField, mappedUnique, compareFields: fields, mapping, options: opts, headerA: datasetA.headers, headerB: datasetB.headers },
  };
}
