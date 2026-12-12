const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

// GET /api/admin/officers
router.get('/officers', async (req, res, next) => {
  try {
    const items = await User.find({ role: 'officer' }).populate('center', 'name').sort('name');
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/officers
router.post('/officers', async (req, res, next) => {
  try {
    const { name, password, center } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!name || !email || !password || !center) {
      return res.status(400).json({ message: 'Name, email, password and center are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const doc = await User.create({ name, email, passwordHash, center, role: 'officer' });
    const item = await User.findById(doc._id).populate('center', 'name');
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/officers/:id
router.delete('/officers/:id', async (req, res, next) => {
  try {
    const item = await User.findOneAndDelete({ _id: req.params.id, role: 'officer' });
    if (!item) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;