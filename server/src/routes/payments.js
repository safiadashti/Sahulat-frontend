const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { nextSeq } = require('../models/Counter');
const { protect, restrict } = require('../middleware/auth');
const notify = require('../utils/notify');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// POST /api/payments/pay  { bookingId }  + header "Idempotency-Key"
// Retrying with the same key returns the SAME payment and never charges twice.
router.post(
  '/pay',
  protect,
  restrict('customer'),
  asyncHandler(async (req, res) => {
    const key = req.headers['idempotency-key'] || req.body.idempotencyKey;
    const { bookingId } = req.body;
    if (!key) return res.status(400).json({ message: 'Idempotency-Key header is required' });
    if (!mongoose.isValidObjectId(bookingId)) return res.status(400).json({ message: 'Invalid booking' });

    // 1) Already processed with this key? Return the original result.
    const prior = await Payment.findOne({ idempotencyKey: key });
    if (prior) {
      if (String(prior.customer) !== String(req.user._id)) return res.status(403).json({ message: 'Key belongs to another user' });
      const me = await User.findById(req.user._id);
      return res.json({ payment: prior, wallet: me.wallet, replayed: true });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking || String(booking.customer) !== String(req.user._id)) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'Cancelled') return res.status(400).json({ message: 'Booking is cancelled' });
    if (booking.paid) {
      const existing = await Payment.findOne({ booking: booking._id });
      return res.json({ payment: existing, wallet: req.user.wallet, replayed: true });
    }

    // 2) Atomic debit: only succeeds if balance is enough
    const debited = await User.findOneAndUpdate(
      { _id: req.user._id, wallet: { $gte: booking.amount } },
      { $inc: { wallet: -booking.amount } },
      { new: true }
    );
    if (!debited) return res.status(402).json({ message: 'Insufficient wallet balance. Please top up.' });

    // 3) Create payment; unique indexes on idempotencyKey and booking stop a racing duplicate
    try {
      const n = await nextSeq('receipt');
      const payment = await Payment.create({
        booking: booking._id,
        customer: req.user._id,
        amount: booking.amount,
        idempotencyKey: key,
        receiptNumber: `RC-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`,
      });
      booking.paid = true;
      booking.paymentId = payment._id;
      await booking.save();
      await notify(req.user._id, 'Payment successful', `PKR ${booking.amount} paid for ${booking.trackingNumber}`, booking._id);
      return res.status(201).json({ payment, wallet: debited.wallet, replayed: false });
    } catch (e) {
      // Duplicate (race) -> give the money back, return the winner
      await User.findByIdAndUpdate(req.user._id, { $inc: { wallet: booking.amount } });
      if (e.code === 11000) {
        const winner = await Payment.findOne({ $or: [{ idempotencyKey: key }, { booking: booking._id }] });
        const me = await User.findById(req.user._id);
        return res.json({ payment: winner, wallet: me.wallet, replayed: true });
      }
      throw e;
    }
  })
);

// POST /api/payments/topup  { amount }  (simulated)
router.post(
  '/topup',
  protect,
  restrict('customer'),
  asyncHandler(async (req, res) => {
    const amount = Number(req.body.amount);
    if (!(amount > 0 && amount <= 100000)) return res.status(400).json({ message: 'Amount must be between 1 and 100000' });
    const u = await User.findByIdAndUpdate(req.user._id, { $inc: { wallet: amount } }, { new: true });
    res.json({ wallet: u.wallet });
  })
);

// GET /api/payments/receipt/:bookingId  (owner customer, assigned provider, admin)
router.get(
  '/receipt/:bookingId',
  protect,
  asyncHandler(async (req, res) => {
    const b = await Booking.findById(req.params.bookingId)
      .populate('customer', 'name phone email')
      .populate('provider', 'name phone');
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    const isOwner = String(b.customer._id) === String(req.user._id);
    const isProvider = b.provider && String(b.provider._id) === String(req.user._id);
    if (!(isOwner || isProvider || req.user.role === 'admin')) return res.status(403).json({ message: 'Not allowed' });
    const payment = await Payment.findOne({ booking: b._id });
    if (!payment) return res.status(404).json({ message: 'No payment for this booking yet' });
    res.json({ booking: b, payment });
  })
);

module.exports = router;
