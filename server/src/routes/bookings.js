const express = require('express');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const Review = require('../models/Review');
const { nextSeq } = require('../models/Counter');
const { protect, restrict } = require('../middleware/auth');
const notify = require('../utils/notify');
const { emitToUser, emitToRole, emitToRoom } = require('../utils/realtime');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Allowed forward transitions (who can do them is checked separately)
const NEXT = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};

async function makeTracking() {
  const n = await nextSeq('booking-' + new Date().getFullYear());
  return `SH-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

// Ownership check: customer owns it, provider is assigned (or may see open jobs), admin sees all
function canView(user, b) {
  if (user.role === 'admin') return true;
  if (user.role === 'customer') return String(b.customer?._id || b.customer) === String(user._id);
  if (user.role === 'provider') {
    const pid = b.provider?._id || b.provider;
    return String(pid) === String(user._id) || (!pid && b.status === 'Requested');
  }
  return false;
}

// POST /api/bookings  (customer)
router.post(
  '/',
  protect,
  restrict('customer'),
  asyncHandler(async (req, res) => {
    const { serviceId, area, address, scheduledAt, notes } = req.body;
    if (!serviceId || !address) return res.status(400).json({ message: 'Service and address are required' });
    const service = await Service.findById(serviceId);
    if (!service || !service.active) return res.status(404).json({ message: 'Service not found' });

    const booking = await Booking.create({
      trackingNumber: await makeTracking(),
      customer: req.user._id,
      service: service._id,
      serviceTitle: service.title,
      category: service.category,
      area: area || req.user.area,
      address,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      notes,
      amount: service.price,
      status: 'Requested',
      history: [{ status: 'Requested', by: req.user._id, byName: req.user.name, note: 'Booking created' }],
    });

    // New-job alert to all verified providers of that category (live + stored)
    const providers = await User.find({
      role: 'provider',
      verificationStatus: 'verified',
      $or: [{ category: service.category }, { category: { $exists: false } }, { category: null }],
    }).select('_id');
    for (const p of providers) {
      await notify(p._id, 'New job available', `${service.title} in ${booking.area || 'your area'} (${booking.trackingNumber})`, booking._id);
    }
    emitToRole('provider', 'job:new', { _id: booking._id, trackingNumber: booking.trackingNumber, serviceTitle: booking.serviceTitle, category: booking.category });
    emitToRole('admin', 'booking:update', { _id: booking._id });

    res.status(201).json({ booking });
  })
);

// GET /api/bookings  (role-scoped list)
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { status, q, category, area } = req.query;
    const filter = {};
    if (req.user.role === 'customer') filter.customer = req.user._id;
    else if (req.user.role === 'provider') {
      if (req.query.scope === 'open') {
        if (req.user.verificationStatus !== 'verified') return res.json({ bookings: [] });
        filter.provider = null;
        filter.status = 'Requested';
        if (req.user.category) filter.category = req.user.category;
      } else filter.provider = req.user._id;
    }
    if (status && req.query.scope !== 'open') filter.status = status;
    if (category) filter.category = category;
    if (area) filter.area = area;
    if (q) {
      const rx = { $regex: String(q).slice(0, 40), $options: 'i' };
      filter.$or = [{ trackingNumber: rx }, { serviceTitle: rx }, { address: rx }];
    }
    const bookings = await Booking.find(filter)
      .populate('customer', 'name phone')
      .populate('provider', 'name phone verificationStatus ratingAvg')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ bookings });
  })
);

// GET /api/bookings/:id
router.get(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const b = await Booking.findById(req.params.id)
      .populate('customer', 'name phone email')
      .populate('provider', 'name phone verificationStatus ratingAvg category');
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    if (!canView(req.user, b)) return res.status(403).json({ message: 'This booking is not yours' });
    res.json({ booking: b });
  })
);

// PATCH /api/bookings/:id/status  (provider moves forward, customer/admin can cancel)
router.patch(
  '/:id/status',
  protect,
  asyncHandler(async (req, res) => {
    const { status, note } = req.body;
    const b = await Booking.findById(req.params.id);
    if (!b) return res.status(404).json({ message: 'Booking not found' });
    if (!Booking.STATUSES.includes(status)) return res.status(400).json({ message: 'Unknown status' });
    if (!NEXT[b.status].includes(status)) {
      return res.status(400).json({ message: `Cannot move from "${b.status}" to "${status}"` });
    }

    const u = req.user;
    if (u.role === 'provider') {
      if (u.verificationStatus !== 'verified') return res.status(403).json({ message: 'Only verified providers can take jobs' });
      if (status === 'Accepted') {
        if (b.provider) return res.status(409).json({ message: 'Job already taken' });
        // Atomic claim so two providers cannot accept the same job
        const claimed = await Booking.findOneAndUpdate(
          { _id: b._id, provider: null, status: 'Requested' },
          { $set: { provider: u._id, status: 'Accepted' }, $push: { history: { status: 'Accepted', by: u._id, byName: u.name, note } } },
          { new: true }
        );
        if (!claimed) return res.status(409).json({ message: 'Job already taken' });
        return finish(claimed, u, res);
      }
      if (String(b.provider) !== String(u._id)) return res.status(403).json({ message: 'This job is not assigned to you' });
      if (status === 'Cancelled') return res.status(403).json({ message: 'Providers cannot cancel; contact support' });
    } else if (u.role === 'customer') {
      if (String(b.customer) !== String(u._id)) return res.status(403).json({ message: 'This booking is not yours' });
      if (status !== 'Cancelled') return res.status(403).json({ message: 'Customers can only cancel' });
      if (!['Requested', 'Accepted'].includes(b.status)) return res.status(400).json({ message: 'Too late to cancel' });
    } // admin: any valid transition

    b.status = status;
    b.history.push({ status, by: u._id, byName: u.name, note });
    await b.save();
    return finish(b, u, res);
  })
);

async function finish(b, actor, res) {
  // Refund wallet if a paid booking is cancelled
  if (b.status === 'Cancelled' && b.paid && b.paymentId) {
    await User.findByIdAndUpdate(b.customer, { $inc: { wallet: b.amount } });
    await notify(b.customer, 'Refund issued', `PKR ${b.amount} returned to your wallet (${b.trackingNumber})`, b._id);
  }
  // Pay provider on completion (simulated)
  if (b.status === 'Completed' && b.paid && b.provider) {
    await User.findByIdAndUpdate(b.provider, { $inc: { wallet: b.amount } });
  }
  const payload = { _id: b._id, trackingNumber: b.trackingNumber, status: b.status, history: b.history };
  emitToUser(b.customer, 'booking:status', payload);
  if (b.provider) emitToUser(b.provider, 'booking:status', payload);
  emitToRoom(`track:${b.trackingNumber}`, 'booking:status', payload);
  emitToRole('admin', 'booking:update', { _id: b._id });
  await notify(b.customer, `Booking ${b.status}`, `${b.serviceTitle} (${b.trackingNumber}) is now "${b.status}"`, b._id);
  if (b.provider && String(actor._id) !== String(b.provider)) {
    await notify(b.provider, `Booking ${b.status}`, `${b.trackingNumber} is now "${b.status}"`, b._id);
  }
  res.json({ booking: b });
}

// POST /api/bookings/:id/review  (customer, completed only)
router.post(
  '/:id/review',
  protect,
  restrict('customer'),
  asyncHandler(async (req, res) => {
    const { rating, comment } = req.body;
    const b = await Booking.findById(req.params.id);
    if (!b || String(b.customer) !== String(req.user._id)) return res.status(404).json({ message: 'Booking not found' });
    if (b.status !== 'Completed' || !b.provider) return res.status(400).json({ message: 'You can review after completion' });
    if (b.reviewed) return res.status(409).json({ message: 'Already reviewed' });
    const r = Number(rating);
    if (!(r >= 1 && r <= 5)) return res.status(400).json({ message: 'Rating must be 1-5' });
    await Review.create({ booking: b._id, customer: req.user._id, customerName: req.user.name, provider: b.provider, rating: r, comment });
    b.reviewed = true;
    await b.save();
    const agg = await Review.aggregate([
      { $match: { provider: b.provider } },
      { $group: { _id: '$provider', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
    ]);
    if (agg[0]) await User.findByIdAndUpdate(b.provider, { ratingAvg: Math.round(agg[0].avg * 10) / 10, ratingCount: agg[0].n });
    res.status(201).json({ message: 'Thanks for your review' });
  })
);

module.exports = router;
