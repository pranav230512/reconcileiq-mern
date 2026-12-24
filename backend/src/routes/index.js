import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import * as auth from '../controllers/authController.js';
import * as jobs from '../controllers/jobController.js';
import * as discrepancies from '../controllers/discrepancyController.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Try again later.' } });
const workLimiter = rateLimit({ windowMs: 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many operations. Slow down.' } });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 2 }, fileFilter: (_req, file, cb) => {
  if (!/\.(csv|txt)$/i.test(file.originalname) && !['text/csv', 'text/plain', 'application/csv'].includes(file.mimetype)) {
    return cb(new Error('Only CSV or TXT files are supported'));
  }
  cb(null, true);
} });

router.get('/health', (_req, res) => res.json({ status: 'ok', service: 'reconcileiq', time: new Date().toISOString() }));
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/logout', auth.logout);

router.use(protect);
router.get('/auth/me', auth.me);
router.patch('/auth/password', authLimiter, auth.changePassword);
router.patch('/auth/profile', auth.updateProfile);

router.get('/dashboard', jobs.dashboard);
router.get('/samples', jobs.getSamples);
router.get('/samples/:id', jobs.getSample);
router.get('/samples/:id/download/:side', jobs.downloadSample);

router.get('/reconciliations', jobs.listJobs);
router.post('/reconciliations', workLimiter, upload.fields([{ name: 'fileA', maxCount: 1 }, { name: 'fileB', maxCount: 1 }]), jobs.createJob);
router.get('/reconciliations/:id', jobs.getJob);
router.delete('/reconciliations/:id', jobs.deleteJob);
router.post('/reconciliations/:id/run', workLimiter, jobs.runJob);
router.get('/reconciliations/:id/results', jobs.getResults);
router.get('/reconciliations/:id/summary', jobs.getSummary);
router.get('/reconciliations/:id/export', jobs.exportReport);
router.get('/reconciliations/:id/discrepancies', discrepancies.listDiscrepancies);

router.get('/discrepancies', discrepancies.listAllDiscrepancies);
router.get('/discrepancies/:id', discrepancies.getDiscrepancy);
router.patch('/discrepancies/:id', discrepancies.updateDiscrepancy);
router.get('/discrepancies/:id/history', discrepancies.getHistory);

export default router;
