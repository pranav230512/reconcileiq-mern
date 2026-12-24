import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/* ---------------- User ---------------- */
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true });
userSchema.methods.comparePassword = function (plain) { return bcrypt.compare(plain, this.passwordHash); };
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  next();
});
export const User = mongoose.model('RIQ_User', userSchema);

/* ---------------- ReconciliationJob ---------------- */
const datasetSchema = new mongoose.Schema({
  filename: String,
  headers: [String],
  rows: [mongoose.Schema.Types.Mixed],
  warnings: [String],
  invalidRows: Number,
}, { _id: false });

const jobSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, enum: ['draft', 'completed'], default: 'draft' },
  datasetA: datasetSchema,
  datasetB: datasetSchema,
  mapping: { type: Map, of: String, default: () => new Map() },
  uniqueField: String,
  compareFields: [String],
  options: { type: mongoose.Schema.Types.Mixed, default: {} },
  summary: { type: mongoose.Schema.Types.Mixed, default: null },
  meta: { type: mongoose.Schema.Types.Mixed, default: null },
  durationMs: Number,
}, { timestamps: true });
jobSchema.index({ owner: 1, createdAt: -1 });
export const ReconciliationJob = mongoose.model('RIQ_Job', jobSchema);

/* ---------------- ComparisonResult ---------------- */
const resultSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_Job', required: true, index: true },
  category: { type: String, enum: ['matched', 'field_mismatch', 'missing_in_a', 'missing_in_b', 'duplicate', 'invalid'], required: true },
  identifier: String,
  rowIndex: Number,
  originalA: mongoose.Schema.Types.Mixed,
  originalB: mongoose.Schema.Types.Mixed,
  differences: [mongoose.Schema.Types.Mixed],
  reason: String,
  dataset: String,
}, { timestamps: true });
resultSchema.index({ job: 1, category: 1 });
export const ComparisonResult = mongoose.model('RIQ_Result', resultSchema);

/* ---------------- Discrepancy ---------------- */
const discrepancySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_Job', required: true, index: true },
  result: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_Result', required: true },
  category: String,
  identifier: String,
  field: String,
  valueA: String,
  valueB: String,
  normalizedA: String,
  normalizedB: String,
  status: { type: String, enum: ['open', 'in_review', 'resolved', 'ignored'], default: 'open', index: true },
  notes: String,
  resolutionReason: String,
  originalResultSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  history: [{
    status: String,
    note: String,
    reason: String,
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_User' },
  }],
}, { timestamps: true });
discrepancySchema.index({ job: 1, status: 1 });
export const Discrepancy = mongoose.model('RIQ_Discrepancy', discrepancySchema);

/* ---------------- ResolutionLog ---------------- */
const logSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_User', required: true, index: true },
  discrepancy: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_Discrepancy', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'RIQ_Job', required: true },
  fromStatus: String,
  toStatus: String,
  note: String,
  reason: String,
  changedAt: { type: Date, default: Date.now },
}, { timestamps: true });
export const ResolutionLog = mongoose.model('RIQ_Log', logSchema);
