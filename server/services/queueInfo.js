const Booking = require('../models/Booking');

const DEFAULT_MINUTES = 10; // used until the center has enough real data today
const WAITING = ['booked', 'arrived', 'quality_checked'];

// Average minutes from "arrived" to "weighed" for farmers already done at this center today
async function averageMinutes(centerId, slotDate) {
  const done = await Booking.find({
    center: centerId,
    slotDate,
    status: { $in: ['weighed', 'payment_initiated', 'paid'] },
  }).select('statusHistory');

  const times = [];
  for (const b of done) {
    const arrived = b.statusHistory.find((h) => h.status === 'arrived');
    const weighed = b.statusHistory.find((h) => h.status === 'weighed');
    if (arrived && weighed) {
      const m = (weighed.at - arrived.at) / 60000;
      if (m >= 1 && m <= 120) times.push(m);
    }
  }

  if (times.length < 3) return DEFAULT_MINUTES;
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return Math.min(60, Math.max(3, avg));
}

// Returns { ahead, waitMinutes } for a booking that is today and still waiting, otherwise null
exports.queueInfo = async (booking, todayDate) => {
  if (!WAITING.includes(booking.status)) return null;
  if (booking.slotDate.getTime() !== todayDate.getTime()) return null;

  const centerId = booking.center._id || booking.center;

  const ahead = await Booking.countDocuments({
    center: centerId,
    slotDate: booking.slotDate,
    tokenNumber: { $lt: booking.tokenNumber },
    status: { $in: WAITING },
  });

  const avg = await averageMinutes(centerId, booking.slotDate);
  return { ahead, waitMinutes: Math.round(ahead * avg) };
};