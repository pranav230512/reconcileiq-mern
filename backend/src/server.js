import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

dotenv.config();
const app = createApp();
const PORT = process.env.PORT || 5002;
connectDB(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`ReconcileIQ API listening on http://localhost:${PORT}`)))
  .catch((err) => { console.error('Database connection failed:', err.message); process.exit(1); });
export default app;
