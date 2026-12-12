const mongoose = require('mongoose');

const STATUSES = [
  'booked', 'arrived', 'quality_checked', 'weighed',
  'payment_initiated', 'paid', 'rejected', 'cancelled',
];

const bookingSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    center: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
    slotDate: { type: Date, required: true },
    quantity: { type: Number, required: true }, // quintals (estimated)
    tokenNumber: { type: Number, required: true },
    status: { type: String, enum: STATUSES, default: 'booked' },
    finalWeight: Number,
    amount: Number,
    rejectionReason: String,
    statusHistory: [
      {
        status: String,
        note: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// One token number per center per day
bookingSchema.index({ center: 1, slotDate: 1, tokenNumber: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.STATUSES = STATUSES;