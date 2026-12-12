const mongoose = require('mongoose');

module.exports = mongoose.model(
  'Schedule',
  new mongoose.Schema(
    {
      center: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true },
      crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
      dailyCapacity: { type: Number, required: true },
      note: String,
    },
    { timestamps: true }
  )
);