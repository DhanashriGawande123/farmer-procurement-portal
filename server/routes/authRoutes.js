const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Too many requests. Please try later' },
});

router.post('/register', authLimiter, c.register);
router.post('/login', authLimiter, c.login);
router.post('/staff-login', authLimiter, c.staffLogin);
router.get('/me', protect, c.me);
router.patch('/language', protect, c.setLanguage);

module.exports = router;