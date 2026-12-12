const router = require('express').Router();
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('farmer'));

// GET /api/notifications
router.get('/', async (req, res, next) => {
  try {
    const items = await Notification.find({ user: req.user._id })
      .sort('-createdAt')
      .limit(50)
      .populate({
        path: 'booking',
        select: 'crop center slotDate',
        populate: [
          { path: 'crop', select: 'name nameMr nameHi' },
          { path: 'center', select: 'name' },
        ],
      });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications/unread-count
router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({ user: req.user._id, read: false });
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ message: 'ok' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;