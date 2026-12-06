const mongoose = require('mongoose');

// Support / help chat. Each user has one "thread" (thread = userId of the person asking for help).
// Admin (customer service) can see and reply to every thread.
const messageSchema = new mongoose.Schema(
  {
    thread: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: String,
    senderRole: { type: String, enum: ['customer', 'provider', 'admin'] },
    text: { type: String, required: true, maxlength: 2000 },
    readByAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Message || mongoose.model('Message', messageSchema);
