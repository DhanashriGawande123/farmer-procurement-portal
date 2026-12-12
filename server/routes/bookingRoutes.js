const router = require('express').Router();
const c = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

router.get('/availability', c.availability); // public

router.use(protect, authorize('farmer'));
router.post('/', c.create);
router.get('/mine', c.mine);
router.patch('/:id/cancel', c.cancel);

module.exports = router;