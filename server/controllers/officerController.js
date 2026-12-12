const bcrypt = require('bcryptjs');
const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const Crop = require('../models/Crop');
const User = require('../models/User');
const { createBookingFor, todayIST, toDate, validDateStr } = require('./bookingController');
const { notifyBooking } = require('../services/notify');

// Allowed next steps from each status (officers cannot skip steps)
const NEXT = {
  booked: ['arrived'],
  arrived: ['quality_checked', 'rejected'],
  quality_checked: ['weighed'],
  weighed: ['payment_initiated'],
  payment_initiated: ['paid'],
};

const populateFull = (q) =>
  q
    .populate('farmer', 'name email village')
    .populate('crop', 'name msp')
    .populate('center', 'name');

// GET /api/officer/queue?date=YYYY-MM-DD
exports.queue = async (req, res, next) => {
  try {
    const date = validDateStr(req.query.date || '') ? req.query.date : todayIST();
    const items = await populateFull(
      Booking.find({ center: req.user.center, slotDate: toDate(date) })
    ).sort('tokenNumber');
    res.json({ date, items });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/officer/bookings/:id/status
exports.updateStatus = async (req, res, next) => {
  try {
    const { status, note, finalWeight, rejectionReason } = req.body;

    const booking = await Booking.findOne({ _id: req.params.id, center: req.user.center });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!(NEXT[booking.status] || []).includes(status)) {
      return res.status(400).json({ message: `Cannot change from "${booking.status}" to "${status}"` });
    }

    if (status === 'rejected') {
      if (!String(rejectionReason || '').trim()) {
        return res.status(400).json({ message: 'Please enter the reason for rejection' });
      }
      booking.rejectionReason = String(rejectionReason).trim();
    }

    if (status === 'weighed') {
      const weight = Number(finalWeight);
      if (!(weight > 0) || weight > 5000) {
        return res.status(400).json({ message: 'Enter a valid weight in quintals' });
      }
      const crop = await Crop.findById(booking.crop);
      booking.finalWeight = weight;
      booking.amount = Math.round(weight * crop.msp * 100) / 100;
    }

    booking.status = status;
    booking.statusHistory.push({ status, note, by: req.user._id });
    await booking.save();
    notifyBooking(booking._id, status); // notification + email + live update

    const item = await populateFull(Booking.findById(booking._id));
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

// GET /api/officer/schedules  -> schedules running today at this officer's center
exports.todaySchedules = async (req, res, next) => {
  try {
    const today = toDate(todayIST());
    const items = await Schedule.find({
      center: req.user.center,
      startDate: { $lte: today },
      endDate: { $gte: today },
    }).populate('crop', 'name');
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

// POST /api/officer/walkin   -> book today's slot for a farmer who is standing at the center
exports.walkin = async (req, res, next) => {
  try {
    const { name, village, dob, schedule: scheduleId, quantity } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid farmer email id' });
    }

    const schedule = await Schedule.findById(scheduleId);
    if (!schedule || String(schedule.center) !== String(req.user.center)) {
      return res.status(403).json({ message: 'This schedule is not at your center' });
    }

    let farmer = await User.findOne({ email, role: 'farmer' });
    let farmerCreated = false;

    if (!farmer) {
      if (!name || !String(name).trim()) {
        return res.status(400).json({ message: 'Farmer name is required for a new farmer' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dob || '') || isNaN(new Date(dob))) {
        return res.status(400).json({ message: 'Valid date of birth is required for a new farmer' });
      }
      farmer = await User.create({
        name: String(name).trim(),
        email,
        village,
        language: 'mr',
        dobHash: await bcrypt.hash(dob, 10),
        role: 'farmer',
      });
      farmerCreated = true;
    }

    const booking = await createBookingFor({
      farmerId: farmer._id,
      scheduleId,
      slotDate: todayIST(),
      quantity: Number(quantity),
      byId: req.user._id,
    });

    res.status(201).json({ booking, farmerCreated, farmerName: farmer.name });
  } catch (err) {
    next(err);
  }
};