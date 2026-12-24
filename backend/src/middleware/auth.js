import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

function extractToken(req) {
  if (req.cookies?.token) return req.cookies.token;
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

export async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ message: 'Authentication required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-only-secret-change-me');
    const user = await User.findById(payload.id).select('name email');
    if (!user) return res.status(401).json({ message: 'Account no longer exists' });
    req.user = user;
    next();
  } catch { return res.status(401).json({ message: 'Invalid or expired session' }); }
}

export function issueToken(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'dev-only-secret-change-me', { expiresIn: '7d' });
  const secure = process.env.NODE_ENV === 'production';
  res.cookie('token', token, { httpOnly: true, secure, sameSite: secure ? 'none' : 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' });
  return token;
}
export function clearToken(res) {
  const secure = process.env.NODE_ENV === 'production';
  res.clearCookie('token', { httpOnly: true, secure, sameSite: secure ? 'none' : 'lax', path: '/' });
}
