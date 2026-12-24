import { Discrepancy, ResolutionLog, ReconciliationJob } from '../models/index.js';
import { parse, discrepancyPatchSchema } from '../validators/schemas.js';
import { asyncHandler } from '../middleware/errors.js';

export const listDiscrepancies = asyncHandler(async (req, res) => {
  const job = await ReconciliationJob.findOne({ _id: req.params.id, owner: req.user._id });
  if (!job) return res.status(404).json({ message: 'Reconciliation job not found' });
  const filter = { job: job._id, owner: req.user._id };
  if (req.query.status && req.query.status !== 'all') filter.status = String(req.query.status).slice(0, 20);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));
  const [items, total] = await Promise.all([
    Discrepancy.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Discrepancy.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit, pages: Math.ceil(total / limit) || 1 });
});

/** Account-wide discrepancy list for the workspace inbox. */
export const listAllDiscrepancies = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.status && req.query.status !== 'all') filter.status = String(req.query.status).slice(0, 20);
  if (req.query.job) filter.job = String(req.query.job).slice(0, 50);
  if (req.query.q) filter.identifier = { $regex: String(req.query.q).slice(0, 100), $options: 'i' };
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));
  const [items, total] = await Promise.all([
    Discrepancy.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Discrepancy.countDocuments(filter),
  ]);
  const jobs = await ReconciliationJob.find({ _id: { $in: items.map((i) => i.job) }, owner: req.user._id }).select('name').lean();
  const jobNames = new Map(jobs.map((j) => [String(j._id), j.name]));
  res.json({ items: items.map((i) => ({ ...i, jobName: jobNames.get(String(i.job)) || 'Job' })), total, page, limit, pages: Math.ceil(total / limit) || 1 });
});

export const getDiscrepancy = asyncHandler(async (req, res) => {
  const d = await Discrepancy.findOne({ _id: req.params.id, owner: req.user._id });
  if (!d) return res.status(404).json({ message: 'Discrepancy not found' });
  res.json(d);
});

/** Status changes append immutable history; original comparison snapshots are never modified. */
export const updateDiscrepancy = asyncHandler(async (req, res) => {
  const data = parse(discrepancyPatchSchema, req.body);
  const d = await Discrepancy.findOne({ _id: req.params.id, owner: req.user._id });
  if (!d) return res.status(404).json({ message: 'Discrepancy not found' });
  const from = d.status;
  if (data.status) d.status = data.status;
  if (data.notes !== undefined) d.notes = data.notes;
  if (data.resolutionReason !== undefined) d.resolutionReason = data.resolutionReason;
  d.history.push({ status: d.status, note: data.notes || '', reason: data.resolutionReason || '', changedBy: req.user._id });
  await d.save();
  await ResolutionLog.create({
    owner: req.user._id, discrepancy: d._id, job: d.job, fromStatus: from, toStatus: d.status,
    note: data.notes || '', reason: data.resolutionReason || '',
  });
  res.json(d);
});

export const getHistory = asyncHandler(async (req, res) => {
  const d = await Discrepancy.findOne({ _id: req.params.id, owner: req.user._id });
  if (!d) return res.status(404).json({ message: 'Discrepancy not found' });
  const logs = await ResolutionLog.find({ discrepancy: d._id, owner: req.user._id }).sort({ createdAt: 1 });
  res.json({ embeddedHistory: d.history, logs, originalResultSnapshot: d.originalResultSnapshot });
});
