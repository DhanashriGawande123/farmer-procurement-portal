const express = require('express');
const makeCrud = require('../controllers/crudFactory');
const { protect, authorize } = require('../middleware/auth');
const Center = require('../models/Center');
const Crop = require('../models/Crop');
const Schedule = require('../models/Schedule');

const router = express.Router();
const adminOnly = [protect, authorize('admin')];

// GET is public (farmers need it). Create/update/delete are admin only.
function resource(path, crud, listMiddleware = []) {
  router.get(path, ...listMiddleware, crud.list);
  router.post(path, ...adminOnly, crud.create);
  router.put(`${path}/:id`, ...adminOnly, crud.update);
  router.delete(`${path}/:id`, ...adminOnly, crud.remove);
}

// /api/schedules?upcoming=1  -> only schedules that have not ended
const upcomingFilter = (req, res, next) => {
  if (req.query.upcoming === '1') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    req.queryFilter = { endDate: { $gte: today } };
  }
  next();
};

resource(
  '/centers',
  makeCrud(Center, {
    sort: 'name',
    allowed: ['name', 'district', 'taluka', 'address', 'dailyCapacity', 'active'],
  })
);

resource(
  '/crops',
  makeCrud(Crop, {
    sort: 'name',
    allowed: ['name', 'nameMr', 'nameHi', 'msp', 'season', 'image', 'active'],
  })
);

resource(
  '/schedules',
  makeCrud(Schedule, {
    populate: 'center crop',
    sort: 'startDate',
    allowed: ['center', 'crop', 'startDate', 'endDate', 'dailyCapacity', 'note'],
    validate: (d) =>
      d.startDate && d.endDate && new Date(d.endDate) < new Date(d.startDate)
        ? 'End date must be on or after the start date'
        : null,
  }),
  [upcomingFilter]
);

module.exports = router;