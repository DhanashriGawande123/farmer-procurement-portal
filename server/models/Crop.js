const mongoose = require('mongoose');

module.exports = mongoose.model(
  'Crop',
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      nameMr: String,
      nameHi: String,
      msp: { type: Number, required: true }, // Rs per quintal
      season: { type: String, enum: ['kharif', 'rabi', 'zaid'] },
      image: String,
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);