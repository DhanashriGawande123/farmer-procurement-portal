const router = require('express').Router();
const c = require('../controllers/officerController');
const { protect, authorize } = require('../middleware/auth');

const needCenter = (req, res, next) => {
  if (!req.user.center) {
    return res.status(400).json({ message: 'No center is assigned to your account. Please contact the admin' });
  }
  next();
};

router.use(protect, authorize('officer'), needCenter);

router.get('/queue', c.queue);
router.patch('/bookings/:id/status', c.updateStatus);
router.get('/schedules', c.todaySchedules);
router.post('/walkin', c.walkin);

module.exports = router;