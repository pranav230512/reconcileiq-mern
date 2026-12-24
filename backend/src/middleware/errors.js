export function notFound(req, res) { res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }); }
export function errorHandler(err, req, res, _next) {
  if (err.name === 'MulterError' || /Only CSV or TXT files/i.test(err.message || '')) err.status = 400;
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[error]', err.message);
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred' : err.message || 'Unexpected error';
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier' });
  if (err.code === 11000) return res.status(409).json({ message: 'A record with that value already exists' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Uploaded file is too large' });
  res.status(status).json({ message, ...(err.details ? { details: err.details } : {}) });
}
export function asyncHandler(fn) { return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); }
