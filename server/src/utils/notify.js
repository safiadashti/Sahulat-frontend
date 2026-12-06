const Notification = require('../models/Notification');
const { emitToUser } = require('./realtime');

// Store notification in MongoDB and push it live through Socket.IO
async function notify(userId, title, message, bookingId) {
  const n = await Notification.create({ user: userId, title, message, booking: bookingId });
  emitToUser(userId, 'notification', n);
  return n;
}

module.exports = notify;
