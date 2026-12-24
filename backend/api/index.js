/** Vercel serverless entry point for ReconcileIQ. */
import dotenv from 'dotenv';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';

dotenv.config();
const app = createApp();
let ready = null;
export default async function handler(req, res) {
  if (!ready) ready = connectDB(process.env.MONGODB_URI);
  try { await ready; } catch (err) { return res.status(500).json({ message: 'Database unavailable', detail: err.message }); }
  return app(req, res);
}
