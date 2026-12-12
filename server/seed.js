require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Center = require('./models/Center');
const Crop = require('./models/Crop');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase();
const flag = (name) => process.argv.includes(name);

// The password is never written in code: use ADMIN_PASSWORD, or a random one is generated
let ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
let generated = false;
if (!ADMIN_PASSWORD) {
  ADMIN_PASSWORD = crypto.randomBytes(9).toString('base64url'); // 12 random characters
  generated = true;
}
if (ADMIN_PASSWORD.length < 8) {
  console.log('ADMIN_PASSWORD must be at least 8 characters.');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'farmer_portal' });
  console.log('Using database:', mongoose.connection.name);

  // Danger: deletes every user (farmers, officers, admin). Only when asked.
  if (flag('--reset-all-users')) {
    try {
      await mongoose.connection.collection('users').drop();
      console.log('All users deleted');
    } catch {
      console.log('No users collection to delete');
    }
  }
  await User.syncIndexes();

  const admin = await User.findOne({ email: ADMIN_EMAIL }).select('+passwordHash');
  let showPassword = false;

  if (!admin) {
    await User.create({
      name: 'Admin',
      email: ADMIN_EMAIL,
      role: 'admin',
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    });
    console.log('Admin created:', ADMIN_EMAIL);
    showPassword = true;
  } else if (flag('--reset-admin')) {
    admin.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    admin.failedAttempts = 0;
    admin.lockUntil = undefined;
    await admin.save();
    console.log('Admin password reset and lock cleared:', ADMIN_EMAIL);
    showPassword = true;
  } else {
    console.log('Admin already exists. Use --reset-admin to set a new password.');
  }

  if (showPassword && generated) {
    console.log('\n==========================================');
    console.log(' Admin password (shown only once, save it):');
    console.log(' ' + ADMIN_PASSWORD);
    console.log('==========================================\n');
  }

  if ((await Center.countDocuments()) === 0) {
    await Center.create({ name: 'Nanded Procurement Center', district: 'Nanded', dailyCapacity: 100 });
  }

  if ((await Crop.countDocuments()) === 0) {
    await Crop.insertMany([
      { name: 'Soybean', nameMr: 'सोयाबीन', nameHi: 'सोयाबीन', msp: 4892, season: 'kharif' },
      { name: 'Cotton',  nameMr: 'कापूस',   nameHi: 'कपास',    msp: 7121, season: 'kharif' },
      { name: 'Tur',     nameMr: 'तूर',     nameHi: 'अरहर',    msp: 7550, season: 'kharif' },
      { name: 'Wheat',   nameMr: 'गहू',     nameHi: 'गेहूं',    msp: 2425, season: 'rabi' },
    ]);
  }

  console.log('Seed done.');
  process.exit(0);
})();