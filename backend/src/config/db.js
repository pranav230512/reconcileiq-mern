import mongoose from 'mongoose';

/** Serverless-friendly connection reuse (separate database from DeployLens). */
let cached = global.riqMongoose || { conn: null, promise: null };
global.riqMongoose = cached;

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured');
  if (cached.conn && cached.conn.readyState === 1) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri, {
      dbName: process.env.MONGODB_DB || 'reconcileiq',
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      bufferCommands: false,
    }).then((m) => m);
  }
  try { cached.conn = await cached.promise; }
  catch (err) { cached.promise = null; throw err; }
  return cached.conn;
}

export async function disconnectDB() {
  if (cached.conn) await cached.conn.disconnect();
  cached.conn = null;
  cached.promise = null;
  global.riqMongoose = cached;
}
