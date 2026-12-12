const mongoose = require('mongoose');

module.exports = mongoose.model(
  'Center',
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      district: { type: String, required: true },
      taluka: String,
      address: String,
      dailyCapacity: { type: Number, default: 100 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);