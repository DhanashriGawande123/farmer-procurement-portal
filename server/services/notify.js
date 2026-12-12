const Notification = require('../models/Notification');
const Booking = require('../models/Booking');
const { sendMail } = require('./mailer');
const { emitToUser, emitQueueChanged } = require('./realtime');

const LOCALES = { mr: 'mr-IN', hi: 'hi-IN', en: 'en-IN' };

const TEXT = {
  mr: {
    subject: 'शेतकरी खरेदी पोर्टल',
    hello: 'नमस्कार',
    token: 'आपला क्रमांक',
    center: 'केंद्र',
    date: 'तारीख',
    amount: 'रक्कम',
    status: {
      booked: 'आपली वेळ पक्की झाली आहे. कृपया आपल्या तारखेला माल घेऊन या.',
      arrived: 'आपण केंद्रावर पोहोचला आहात. कृपया आपल्या क्रमांकाची वाट पहा.',
      quality_checked: 'आपल्या मालाची प्रत तपासली आहे.',
      weighed: 'आपल्या मालाचे वजन झाले आहे.',
      payment_initiated: 'आपले पैसे पाठवणे सुरू झाले आहे. लवकरच बँक खात्यात जमा होतील.',
      paid: 'आपले पैसे जमा झाले आहेत. धन्यवाद!',
      rejected: 'आपला माल स्वीकारला गेला नाही.',
    },
  },
  hi: {
    subject: 'किसान खरीद पोर्टल',
    hello: 'नमस्ते',
    token: 'आपका नंबर',
    center: 'केंद्र',
    date: 'तारीख',
    amount: 'राशि',
    status: {
      booked: 'आपका स्लॉट पक्का हो गया है। कृपया अपनी तारीख पर फसल लेकर आएँ।',
      arrived: 'आप केंद्र पर पहुँच गए हैं। कृपया अपने नंबर का इंतज़ार करें।',
      quality_checked: 'आपकी फसल की गुणवत्ता जाँच ली गई है।',
      weighed: 'आपकी फसल की तौल हो गई है।',
      payment_initiated: 'आपका भुगतान शुरू हो गया है। जल्द ही बैंक खाते में आ जाएगा।',
      paid: 'आपका भुगतान पूरा हो गया है। धन्यवाद!',
      rejected: 'आपकी फसल स्वीकार नहीं की गई।',
    },
  },
  en: {
    subject: 'Farmer Procurement Portal',
    hello: 'Hello',
    token: 'Your turn number',
    center: 'Center',
    date: 'Date',
    amount: 'Amount',
    status: {
      booked: 'Your slot is confirmed. Please come on your date with your crop.',
      arrived: 'You have reached the center. Please wait for your turn.',
      quality_checked: 'Your crop quality has been checked.',
      weighed: 'Your crop has been weighed.',
      payment_initiated: 'Your payment has started. It will reach your bank account soon.',
      paid: 'Your payment is complete. Thank you!',
      rejected: 'Your crop was not accepted.',
    },
  },
};

// Creates the in-app notification, pushes it live, and emails the farmer.
// Never throws: a failed email must not break a booking or status update.
exports.notifyBooking = async (bookingId, status) => {
  try {
    const b = await Booking.findById(bookingId)
      .populate('farmer', 'name email language')
      .populate('center', 'name');
    if (!b || !b.farmer) return;

    await Notification.create({
      user: b.farmer._id,
      booking: b._id,
      status,
      tokenNumber: b.tokenNumber,
    });
    emitToUser(b.farmer._id, 'notification:new', { bookingId: String(b._id), status });
    if (b.center) emitQueueChanged(b.center._id);

    const lang = TEXT[b.farmer.language] ? b.farmer.language : 'en';
    const tx = TEXT[lang];
    const date = b.slotDate.toLocaleDateString(LOCALES[lang], {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    });

    const lines = [
      `${tx.hello} ${b.farmer.name},`,
      '',
      tx.status[status] || '',
      '',
      `${tx.token}: ${b.tokenNumber}`,
      `${tx.center}: ${b.center ? b.center.name : '-'}`,
      `${tx.date}: ${date}`,
    ];
    if (b.amount && ['weighed', 'payment_initiated', 'paid'].includes(status)) {
      lines.push(`${tx.amount}: ₹${b.amount.toLocaleString('en-IN')}`);
    }

    await sendMail({ to: b.farmer.email, subject: tx.subject, text: lines.join('\n') });
  } catch (err) {
    console.error('notifyBooking failed:', err.message);
  }
};