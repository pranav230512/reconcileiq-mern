import { User } from '../models/index.js';
import { issueToken, clearToken } from '../middleware/auth.js';
import { parse, registerSchema, loginSchema, passwordSchema } from '../validators/schemas.js';
import { asyncHandler } from '../middleware/errors.js';

export const register = asyncHandler(async (req, res) => {
  const data = parse(registerSchema, req.body);
  if (await User.findOne({ email: data.email.toLowerCase() })) return res.status(409).json({ message: 'An account with that email already exists' });
  const user = await User.create({ name: data.name, email: data.email.toLowerCase(), passwordHash: data.password });
  issueToken(res, user);
  res.status(201).json({ user: { id: user._id, name: user.name, email: user.email } });
});
export const login = asyncHandler(async (req, res) => {
  const data = parse(loginSchema, req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await user.comparePassword(data.password))) return res.status(401).json({ message: 'Invalid email or password' });
  issueToken(res, user);
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
});
export const logout = (_req, res) => { clearToken(res); res.json({ message: 'Signed out' }); };
export const me = (req, res) => res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email } });
export const updateProfile = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
  req.user.name = name;
  await req.user.save();
  res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = parse(passwordSchema, req.body);
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(data.currentPassword))) return res.status(400).json({ message: 'Current password is incorrect' });
  user.passwordHash = data.newPassword; await user.save();
  res.json({ message: 'Password updated' });
});
