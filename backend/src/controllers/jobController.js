import { ReconciliationJob, ComparisonResult, Discrepancy, ResolutionLog } from '../models/index.js';
import { parseCsvBuffer, previewOf, CsvError, csvCell } from '../services/csvService.js';
import { reconcile } from '../services/comparisonService.js';
import { SAMPLES, sampleList } from '../services/samples.js';
import { parse, jobSchema, runSchema } from '../validators/schemas.js';
import { asyncHandler } from '../middleware/errors.js';

/** Suggest a column mapping when names differ by case, whitespace or common synonyms. */
function suggestMapping(aHeaders, bHeaders) {
  const mapping = {};
  const normal = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const h of aHeaders) {
    const n = normal(h);
    const exact = bHeaders.find((b) => normal(b) === n);
    if (exact) { mapping[h] = exact; continue; }
    const synonyms = { employeeid: ['empid', 'employeeid'], employeename: ['name', 'employeename'], department: ['team', 'department'], sku: ['itemcode', 'sku'], itemname: ['product', 'itemname'], qty: ['stock', 'qty'], rollno: ['rollno', 'rollnumber'], student: ['name', 'student'] };
    const candidates = synonyms[n] || [];
    const found = bHeaders.find((b) => candidates.includes(normal(b)));
    if (found) mapping[h] = found;
  }
  return mapping;
}

const asDataset = (d) => ({ filename: d.filename || 'dataset.csv', headers: d.headers, rows: d.rows, warnings: d.warnings || [], invalidRows: d.invalidRows || 0 });

export const getSamples = (_req, res) => res.json(sampleList());
export const getSample = (req, res) => {
  const s = SAMPLES.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ message: 'Sample dataset not found' });
  res.json({ ...s, mapping: s.mappingHints });
};
export const downloadSample = (req, res) => {
  const s = SAMPLES.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ message: 'Sample dataset not found' });
  const content = req.params.side === 'b' ? s.datasetB : s.datasetA;
  const filename = req.params.side === 'b' ? s.filenameB : s.filenameA;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
};

/** Create a job from uploaded CSV files (multipart) or parsed JSON datasets. */
export const createJob = asyncHandler(async (req, res) => {
  let payload;
  if (req.files?.fileA && req.files?.fileB) {
    const fileA = req.files.fileA[0];
    const fileB = req.files.fileB[0];
    const a = parseCsvBuffer(fileA.buffer, fileA.originalname);
    const b = parseCsvBuffer(fileB.buffer, fileB.originalname);
    const mapping = suggestMapping(a.headers, b.headers);
    const uniqueField = a.headers.find((h) => /id|sku|roll|code/i.test(h)) || a.headers[0];
    payload = {
      name: req.body.name || `${fileA.originalname.replace(/\.[^.]+$/, '')} vs ${fileB.originalname.replace(/\.[^.]+$/, '')}`,
      datasetA: a, datasetB: b, mapping, uniqueField,
      compareFields: a.headers.filter((h) => h !== uniqueField), options: {},
    };
  } else {
    payload = parse(jobSchema, req.body);
  }
  if (payload.datasetA.rows.length > 5000 || payload.datasetB.rows.length > 5000) throw new CsvError('Dataset exceeds the 5000 row limit', 413);
  const job = await ReconciliationJob.create({
    owner: req.user._id, name: payload.name,
    datasetA: asDataset(payload.datasetA), datasetB: asDataset(payload.datasetB),
    mapping: payload.mapping || {}, uniqueField: payload.uniqueField,
    compareFields: payload.compareFields || [], options: payload.options || {}, status: 'draft',
  });
  res.status(201).json({
    job,
    previews: { A: previewOf(job.datasetA), B: previewOf(job.datasetB) },
    suggestion: { mapping: job.mapping, uniqueField: job.uniqueField, compareFields: job.compareFields },
  });
});

export const listJobs = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.q) filter.name = { $regex: String(req.query.q).slice(0, 120), $options: 'i' };
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
  }
  const jobs = await ReconciliationJob.find(filter).sort({ createdAt: -1 }).limit(200).select('-datasetA.rows -datasetB.rows').lean();
  const unresolved = await Discrepancy.aggregate([
    { $match: { owner: req.user._id, status: { $in: ['open', 'in_review'] } } },
    { $group: { _id: '$job', count: { $sum: 1 } } },
  ]);
  const byJob = new Map(unresolved.map((u) => [String(u._id), u.count]));
  res.json(jobs.map((j) => ({ ...j, unresolved: byJob.get(String(j._id)) || 0 })));
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  res.json({ job, previews: { A: previewOf(job.datasetA), B: previewOf(job.datasetB) } });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const discrepancies = await Discrepancy.find({ job: job._id, owner: req.user._id }).select('_id');
  await Promise.all([
    ComparisonResult.deleteMany({ job: job._id, owner: req.user._id }),
    ResolutionLog.deleteMany({ job: job._id, owner: req.user._id }),
    Discrepancy.deleteMany({ job: job._id, owner: req.user._id }),
  ]);
  await job.deleteOne();
  res.json({ message: 'Job and related records deleted', removedDiscrepancies: discrepancies.length });
});

/** Run the comparison engine and persist results + one discrepancy per field difference / missing record. */
export const runJob = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const overrides = parse(runSchema, req.body || {});
  if (overrides.datasetA) job.datasetA = asDataset(overrides.datasetA);
  if (overrides.datasetB) job.datasetB = asDataset(overrides.datasetB);
  if (overrides.mapping) job.mapping = overrides.mapping;
  if (overrides.uniqueField) job.uniqueField = overrides.uniqueField;
  if (overrides.compareFields) job.compareFields = overrides.compareFields;
  if (overrides.options) job.options = overrides.options;

  const outcome = reconcile({
    datasetA: job.datasetA, datasetB: job.datasetB,
    mapping: Object.fromEntries(job.mapping instanceof Map ? job.mapping : Object.entries(job.mapping)),
    uniqueField: job.uniqueField, compareFields: job.compareFields, options: job.options,
  });

  // Replace previous run artifacts so re-running never double-counts.
  await Promise.all([
    ComparisonResult.deleteMany({ job: job._id, owner: req.user._id }),
    Discrepancy.deleteMany({ job: job._id, owner: req.user._id }),
    ResolutionLog.deleteMany({ job: job._id, owner: req.user._id }),
  ]);

  const rows = [];
  const r = outcome.records;
  for (const rec of r.matched) rows.push({ owner: req.user._id, job: job._id, category: 'matched', identifier: rec.id, rowIndex: rec.rowA, originalA: rec.originalA, originalB: rec.originalB, differences: [] });
  for (const rec of r.fieldMismatch) rows.push({ owner: req.user._id, job: job._id, category: 'field_mismatch', identifier: rec.id, rowIndex: rec.rowA, originalA: rec.originalA, originalB: rec.originalB, differences: rec.differences });
  for (const rec of r.missingInB) rows.push({ owner: req.user._id, job: job._id, category: 'missing_in_b', identifier: rec.id, rowIndex: rec.row, originalA: rec.original });
  for (const rec of r.missingInA) rows.push({ owner: req.user._id, job: job._id, category: 'missing_in_a', identifier: rec.id, rowIndex: rec.row, originalB: rec.original });
  for (const d of r.duplicates) rows.push({ owner: req.user._id, job: job._id, category: 'duplicate', identifier: d.id, rowIndex: d.row, reason: `Duplicate identifier in Dataset ${d.dataset}`, dataset: d.dataset, originalA: d.dataset === 'A' ? { raw: d.raw } : undefined, originalB: d.dataset === 'B' ? { raw: d.raw } : undefined });
  for (const d of r.invalid) rows.push({ owner: req.user._id, job: job._id, category: 'invalid', identifier: '', rowIndex: d.row, reason: d.reason, dataset: d.dataset });
  const inserted = rows.length ? await ComparisonResult.insertMany(rows) : [];
  const byCategory = {};
  inserted.forEach((doc) => { byCategory[doc.category] = (byCategory[doc.category] || 0) + 1; });
  const resultMap = new Map(inserted.map((x) => [`${x.category}|${x.identifier}|${x.rowIndex}`, x._id]));
  const resultId = (category, identifier, rowIndex) => resultMap.get(`${category}|${identifier}|${rowIndex}`);

  const discrepancies = [];
  for (const rec of r.fieldMismatch) {
    for (const d of rec.differences) {
      discrepancies.push({
        owner: req.user._id, job: job._id, result: resultId('field_mismatch', rec.id, rec.rowA),
        category: 'field_mismatch', identifier: rec.id, field: d.field,
        valueA: d.valueA, valueB: d.valueB, normalizedA: d.normalizedA, normalizedB: d.normalizedB,
        status: 'open', notes: '', history: [{ status: 'open', note: 'Detected during reconciliation', changedBy: req.user._id }],
        originalResultSnapshot: { valueA: d.valueA, valueB: d.valueB, normalizedA: d.normalizedA, normalizedB: d.normalizedB },
      });
    }
  }
  for (const [category, list] of [['missing_in_b', r.missingInB], ['missing_in_a', r.missingInA], ['duplicate', r.duplicates], ['invalid', r.invalid]]) {
    for (const rec of list) {
      discrepancies.push({
        owner: req.user._id, job: job._id, result: resultId(category, rec.id ?? '', rec.row), category, identifier: rec.id || '(invalid)', field: job.uniqueField,
        valueA: category === 'missing_in_b' || category === 'duplicate' ? String(rec.raw ?? rec.id ?? '') : '',
        valueB: category === 'missing_in_a' ? String(rec.id ?? '') : '',
        status: 'open', notes: '', history: [{ status: 'open', note: 'Detected during reconciliation', changedBy: req.user._id }],
        originalResultSnapshot: { ...rec },
      });
    }
  }
  if (discrepancies.length) await Discrepancy.insertMany(discrepancies);

  job.summary = outcome.summary; job.meta = outcome.meta; job.status = 'completed'; job.durationMs = outcome.summary.durationMs;
  await job.save();
  res.json({ job, summary: outcome.summary, countsByCategory: byCategory, discrepancyCount: discrepancies.length });
});

export const getResults = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const filter = { job: job._id, owner: req.user._id };
  if (req.query.category && req.query.category !== 'all') filter.category = String(req.query.category).slice(0, 40);
  if (req.query.q) filter.identifier = { $regex: String(req.query.q).slice(0, 100), $options: 'i' };
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));
  const sortField = ['createdAt', 'identifier', 'category'].includes(req.query.sort) ? req.query.sort : 'createdAt';
  const order = req.query.order === 'asc' ? 1 : -1;
  const [items, total] = await Promise.all([
    ComparisonResult.find(filter).sort({ [sortField]: order }).skip((page - 1) * limit).limit(limit).lean(),
    ComparisonResult.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit, pages: Math.ceil(total / limit) || 1 });
});

export const getSummary = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id }).select('-datasetA.rows -datasetB.rows');
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const statusCounts = await Discrepancy.aggregate([{ $match: { job: job._id, owner: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
  res.json({ summary: job.summary, meta: job.meta, status: job.status, discrepancyStatuses: statusCounts });
});

export const exportReport = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const type = req.query.type || 'full';
  if (type === 'summary') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="reconcileiq-summary-${job._id}.json"`);
    return res.json({ job: { id: job._id, name: job.name, createdAt: job.createdAt, status: job.status }, summary: job.summary, meta: job.meta });
  }
  const filter = { job: job._id, owner: req.user._id };
  if (type === 'discrepancies') filter.category = { $ne: 'matched' };
  const rows = await ComparisonResult.find(filter).sort({ createdAt: 1 }).lean();
  const header = ['identifier', 'category', 'row', 'field', 'valueA', 'valueB', 'outcome'];
  const lines = [header.join(',')];
  for (const row of rows) {
    if (row.differences?.length) {
      for (const d of row.differences) lines.push([row.identifier, row.category, row.rowIndex, d.field, d.valueA, d.valueB, d.outcome].map(csvCell).join(','));
    } else {
      lines.push([row.identifier, row.category, row.rowIndex, '', row.originalA ? JSON.stringify(row.originalA) : '', row.originalB ? JSON.stringify(row.originalB) : '', row.reason || 'difference'].map(csvCell).join(','));
    }
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="reconcileiq-${type}-${job._id}.csv"`);
  res.send('\uFEFF' + lines.join('\r\n') + '\r\n'); // BOM improves Excel opening; formulas are escaped by csvCell.
});

export const dashboard = asyncHandler(async (req, res) => {
  const [totalJobs, jobs, statuses, recentJobs, history] = await Promise.all([
    ReconciliationJob.countDocuments({ owner: req.user._id }),
    ReconciliationJob.aggregate([{ $match: { owner: req.user._id, summary: { $ne: null } } }, { $group: { _id: null, recordsA: { $sum: '$summary.recordCountA' }, recordsB: { $sum: '$summary.recordCountB' }, matched: { $sum: '$summary.matched' }, mismatch: { $sum: '$summary.fieldMismatch' }, missingA: { $sum: '$summary.missingInA' }, missingB: { $sum: '$summary.missingInB' }, duplicates: { $sum: '$summary.duplicateIdentifiers' }, invalid: { $sum: '$summary.invalidIdentifiers' } } }]),
    Discrepancy.aggregate([{ $match: { owner: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    ReconciliationJob.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(8).select('name status createdAt summary').lean(),
    ReconciliationJob.find({ owner: req.user._id, status: 'completed' }).sort({ createdAt: 1 }).limit(20).select('name createdAt summary').lean(),
  ]);
  const s = jobs[0] || {};
  const counts = Object.fromEntries(statuses.map((x) => [x._id, x.count]));
  res.json({
    totalJobs,
    totalRecordsCompared: (s.recordsA || 0) + (s.recordsB || 0),
    matchedRecords: s.matched || 0, mismatchedRecords: s.mismatch || 0,
    missingRecords: (s.missingA || 0) + (s.missingB || 0),
    duplicateRecords: s.duplicates || 0, invalidRecords: s.invalid || 0,
    pendingDiscrepancies: (counts.open || 0) + (counts.in_review || 0),
    resolvedDiscrepancies: (counts.resolved || 0) + (counts.ignored || 0),
    discrepancyStatuses: [
      { name: 'Open', value: counts.open || 0 }, { name: 'In review', value: counts.in_review || 0 },
      { name: 'Resolved', value: counts.resolved || 0 }, { name: 'Ignored', value: counts.ignored || 0 },
    ],
    outcomes: [
      { name: 'Matched', value: s.matched || 0 }, { name: 'Field mismatch', value: s.mismatch || 0 },
      { name: 'Missing', value: (s.missingA || 0) + (s.missingB || 0) }, { name: 'Duplicate', value: s.duplicates || 0 },
    ],
    recentJobs: recentJobs.map((j) => ({ id: j._id, name: j.name, status: j.status, createdAt: j.createdAt, matchRate: j.summary?.matchRate ?? null })),
    history: history.map((j) => ({ name: j.name.slice(0, 18), date: new Date(j.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), matchRate: j.summary?.matchRate ?? 0 })),
  });
});
