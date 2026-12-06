const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    // Idempotency: one key can only ever create one payment
    idempotencyKey: { type: String, required: true, unique: true },
    receiptNumber: { type: String, unique: true },
    method: { type: String, default: 'Sahulat Wallet' },
    status: { type: String, default: 'Paid' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
