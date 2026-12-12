const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const GENERIC_ERROR = 'Email or date of birth is incorrect';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email,
  role: u.role, language: u.language, village: u.village,
});

const cleanEmail = (v) => String(v || '').trim().toLowerCase();
const validEmail = (v) => /^\S+@\S+\.\S+$/.test(v);
const validDob = (dob) => /^\d{4}-\d{2}-\d{2}$/.test(dob) && !isNaN(new Date(dob));

async function checkSecret(user, isMatch) {
  if (user.lockUntil && user.lockUntil > Date.now()) return 'locked';
  if (isMatch) {
    user.failedAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    return 'ok';
  }
  user.failedAttempts += 1;
  if (user.failedAttempts >= MAX_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    user.failedAttempts = 0;
  }
  await user.save();
  return 'fail';
}

// POST /api/auth/register  (farmers)
exports.register = async (req, res, next) => {
  try {
    const { name, dob, village, language } = req.body;
    const email = cleanEmail(req.body.email);

    if (!name || !email || !dob) {
      return res.status(400).json({ message: 'Name, email and date of birth are required' });
    }
    if (!validEmail(email)) return res.status(400).json({ message: 'Invalid email id' });
    if (!validDob(dob)) return res.status(400).json({ message: 'Invalid date of birth' });

    const dobHash = await bcrypt.hash(dob, 10);
    const user = await User.create({ name, email, dobHash, village, language, role: 'farmer' });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login  (farmer: email + DOB)
exports.login = async (req, res, next) => {
  try {
    const email = cleanEmail(req.body.email);
    const { dob } = req.body;
    if (!email || !dob) return res.status(400).json({ message: GENERIC_ERROR });

    const user = await User.findOne({ email, role: 'farmer' }).select('+dobHash');
    if (!user) return res.status(401).json({ message: GENERIC_ERROR });

    const result = await checkSecret(user, await bcrypt.compare(dob, user.dobHash));
    if (result === 'locked') {
      return res.status(423).json({ message: `Too many attempts. Try again after ${LOCK_MINUTES} minutes` });
    }
    if (result === 'fail') return res.status(401).json({ message: GENERIC_ERROR });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/staff-login  (officer/admin: email + password)
exports.staffLogin = async (req, res, next) => {
  try {
    const email = cleanEmail(req.body.email);
    const { password } = req.body;
    const user = await User.findOne({ email, role: { $in: ['officer', 'admin'] } }).select('+passwordHash');
    if (!user) return res.status(401).json({ message: 'Email or password is incorrect' });

    const result = await checkSecret(user, await bcrypt.compare(password || '', user.passwordHash));
    if (result === 'locked') {
      return res.status(423).json({ message: `Too many attempts. Try again after ${LOCK_MINUTES} minutes` });
    }
    if (result === 'fail') return res.status(401).json({ message: 'Email or password is incorrect' });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.me = (req, res) => res.json({ user: publicUser(req.user) });

// PATCH /api/auth/language
exports.setLanguage = async (req, res, next) => {
  try {
    const { language } = req.body;
    if (!['mr', 'hi', 'en'].includes(language)) {
      return res.status(400).json({ message: 'Unsupported language' });
    }
    req.user.language = language;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (err) {
    next(err);
  }
};