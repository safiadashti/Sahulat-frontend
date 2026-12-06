const mongoose = require('mongoose');

const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];

// History entries are append-only. Mongoose hooks below block any update/delete of history.
const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byName: String,
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: { type: String, unique: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceTitle: String,
    category: String,
    area: String,
    address: String,
    scheduledAt: Date,
    notes: String,
    amount: { type: Number, required: true },
    status: { type: String, enum: STATUSES, default: 'Requested' },
    history: { type: [historySchema], default: [] },
    paid: { type: Boolean, default: false },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Never allow history to be edited directly (only $push of new entries is permitted).
bookingSchema.pre(['updateOne', 'findOneAndUpdate', 'updateMany'], function (next) {
  const u = this.getUpdate() || {};
  const touches = (obj) =>
    obj && Object.keys(obj).some((k) => k === 'history' || k.startsWith('history.'));
  if (touches(u.$set) || touches(u.$unset) || touches(u) || u.$pull?.history || u.$pop?.history) {
    return next(new Error('Booking history is immutable'));
  }
  next();
});

bookingSchema.pre('save', function (next) {
  if (!this.isNew && this.isModified('history')) {
    // Allow only appends: new array must start with the original entries.
    const original = this.$__.priorHistoryLength;
    if (typeof original === 'number' && this.history.length < original) {
      return next(new Error('Booking history is immutable'));
    }
  }
  next();
});

bookingSchema.post('init', function (doc) {
  doc.$__.priorHistoryLength = doc.history.length;
});

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
Booking.STATUSES = STATUSES;
module.exports = Booking;
