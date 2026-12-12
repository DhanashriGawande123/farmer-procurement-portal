const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^\S+@\S+\.\S+$/,
    },
    role: { type: String, enum: ['farmer', 'officer', 'admin'], default: 'farmer' },
    language: { type: String, enum: ['mr', 'hi', 'en'], default: 'mr' },
    village: { type: String, trim: true },

    dobHash: { type: String, select: false },       // farmer login
    passwordHash: { type: String, select: false },  // officer/admin login

    center: { type: mongoose.Schema.Types.ObjectId, ref: 'Center' },

    failedAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);