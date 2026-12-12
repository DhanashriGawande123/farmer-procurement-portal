const mongoose = require('mongoose');

module.exports = mongoose.model(
  'Notification',
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
      status: { type: String, required: true },
      tokenNumber: Number,
      read: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);