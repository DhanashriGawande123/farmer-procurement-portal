const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const { notifyBooking } = require('../services/notify');
const { emitQueueChanged } = require('../services/realtime');
const { queueInfo } = require('../services/queueInfo');

const DAY = 24 * 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 60;

const httpError = (status, message) => Object.assign(new Error(message), { status });

// "Today" in India time, as YYYY-MM-DD
const todayIST = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const toDate = (s) => new Date(`${s}T00:00:00.000Z`);
const toStr = (d) => d.toISOString().slice(0, 10);
const validDateStr = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(toDate(s));

const populateBooking = (q) =>
  q.populate('center', 'name district').populate('crop', 'name nameMr nameHi msp');

// Shared by farmer self-booking and officer walk-in booking
async function createBookingFor({ farmerId, scheduleId, slotDate, quantity, byId }) {
  if (!scheduleId || !slotDate || !(quantity > 0)) {
    throw httpError(400, 'Schedule, date and quantity are required');
  }
  if (quantity > 1000) throw httpError(400, 'Quantity must be 1000 quintals or less');
  if (!validDateStr(slotDate)) throw httpError(400, 'Invalid date');

  const schedule = await Schedule.findById(scheduleId).populate('center');
  if (!schedule || !schedule.center) throw httpError(404, 'Schedule not found');
  if (schedule.center.active === false) {
    throw httpError(400, 'This center is not accepting bookings now');
  }

  const slot = toDate(slotDate);
  const today = toDate(todayIST());
  if (slot < today) throw httpError(400, 'This date has already passed');
  if (slot > new Date(today.getTime() + MAX_DAYS_AHEAD * DAY)) {
    throw httpError(400, 'This date is too far ahead');
  }
  if (slot < toDate(toStr(schedule.startDate)) || slot > toDate(toStr(schedule.endDate))) {
    throw httpError(400, 'Procurement is not scheduled on this date');
  }

  const already = await Booking.findOne({
    farmer: farmerId,
    schedule: schedule._id,
    slotDate: slot,
    status: { $ne: 'cancelled' },
  });
  if (already) throw httpError(409, 'This farmer already has a booking for this date');

  const live = { slotDate: slot, status: { $ne: 'cancelled' } };
  const [schedCount, centerCount] = await Promise.all([
    Booking.countDocuments({ ...live, schedule: schedule._id }),
    Booking.countDocuments({ ...live, center: schedule.center._id }),
  ]);
  if (schedCount >= schedule.dailyCapacity || centerCount >= schedule.center.dailyCapacity) {
    throw httpError(409, 'No slots left on this date. Please choose another date');
  }

  // Next token number for this center and day (retry if two bookings happen at the same moment)
  for (let attempt = 0; attempt < 5; attempt++) {
    const last = await Booking.findOne({ center: schedule.center._id, slotDate: slot })
      .sort('-tokenNumber')
      .select('tokenNumber');
    const tokenNumber = (last ? last.tokenNumber : 0) + 1;

    try {
      const doc = await Booking.create({
        farmer: farmerId,
        schedule: schedule._id,
        center: schedule.center._id,
        crop: schedule.crop,
        slotDate: slot,
        quantity,
        tokenNumber,
        statusHistory: [{ status: 'booked', by: byId }],
      });
      notifyBooking(doc._id, 'booked'); // not awaited on purpose
      return await populateBooking(Booking.findById(doc._id));
    } catch (err) {
      if (err.code === 11000 && attempt < 4) continue;
      throw err;
    }
  }
  throw httpError(409, 'Please try again');
}

exports.createBookingFor = createBookingFor;
exports.todayIST = todayIST;
exports.toDate = toDate;
exports.validDateStr = validDateStr;

// GET /api/bookings/availability?schedule=ID   (public)
exports.availability = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.query.schedule).populate('center');
    if (!schedule || !schedule.center) {
      return res.status(404).json({ message: 'Schedule not found' });
    }
    if (schedule.center.active === false) return res.json({ dates: [] });

    const today = toDate(todayIST());
    const schedStart = toDate(toStr(schedule.startDate));
    const schedEnd = toDate(toStr(schedule.endDate));
    const start = schedStart > today ? schedStart : today;
    const limit = new Date(today.getTime() + MAX_DAYS_AHEAD * DAY);
    const end = schedEnd < limit ? schedEnd : limit;

    const base = { status: { $ne: 'cancelled' }, slotDate: { $gte: start, $lte: end } };
    const group = { $group: { _id: '$slotDate', n: { $sum: 1 } } };
    const [schedRows, centerRows] = await Promise.all([
      Booking.aggregate([{ $match: { ...base, schedule: schedule._id } }, group]),
      Booking.aggregate([{ $match: { ...base, center: schedule.center._id } }, group]),
    ]);
    const toMap = (rows) => Object.fromEntries(rows.map((r) => [toStr(r._id), r.n]));
    const schedMap = toMap(schedRows);
    const centerMap = toMap(centerRows);

    const dates = [];
    for (let d = start; d <= end; d = new Date(d.getTime() + DAY)) {
      const key = toStr(d);
      const remaining = Math.max(
        0,
        Math.min(
          schedule.dailyCapacity - (schedMap[key] || 0),
          schedule.center.dailyCapacity - (centerMap[key] || 0)
        )
      );
      dates.push({ date: key, remaining });
    }
    res.json({ dates });
  } catch (err) {
    next(err);
  }
};

// POST /api/bookings   (farmer)
exports.create = async (req, res, next) => {
  try {
    const booking = await createBookingFor({
      farmerId: req.user._id,
      scheduleId: req.body.schedule,
      slotDate: req.body.slotDate,
      quantity: Number(req.body.quantity),
      byId: req.user._id,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/mine   (farmer) - includes waiting-time info for today's bookings
exports.mine = async (req, res, next) => {
  try {
    const docs = await populateBooking(Booking.find({ farmer: req.user._id })).sort('-slotDate -createdAt');
    const today = toDate(todayIST());
    const items = await Promise.all(
      docs.map(async (d) => ({ ...d.toObject(), queue: await queueInfo(d, today) }))
    );
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/bookings/:id/cancel   (farmer, only while still "booked")
exports.cancel = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, farmer: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status !== 'booked') {
      return res.status(400).json({ message: 'Only a booked slot can be cancelled' });
    }
    booking.status = 'cancelled';
    booking.statusHistory.push({ status: 'cancelled', by: req.user._id });
    await booking.save();
    emitQueueChanged(booking.center);
    res.json({ message: 'Cancelled' });
  } catch (err) {
    next(err);
  }
};