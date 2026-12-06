const express = require('express');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { protect, restrict } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect, restrict('admin'));

// GET /api/admin/stats
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [byStatus, byCategory, byArea, revenue, customers, providers, pendingProviders, totalBookings] = await Promise.all([
      Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Booking.aggregate([{ $group: { _id: { $ifNull: ['$area', 'Unknown'] }, count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'provider' }),
      User.countDocuments({ role: 'provider', verificationStatus: 'pending' }),
      Booking.countDocuments(),
    ]);
    res.json({
      totalBookings,
      customers,
      providers,
      pendingProviders,
      revenue: revenue[0]?.total || 0,
      paidCount: revenue[0]?.count || 0,
      byStatus: byStatus.map((x) => ({ label: x._id, count: x.count })),
      byCategory: byCategory.map((x) => ({ label: x._id || 'Other', count: x.count })),
      byArea: byArea.map((x) => ({ label: x._id, count: x.count })),
    });
  })
);

// GET /api/admin/users?role=&q=
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.q) {
      const rx = { $regex: String(req.query.q).slice(0, 40), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json({ users });
  })
);

// GET /api/admin/report.csv  (stretch: CSV export of bookings)
router.get(
  '/report.csv',
  asyncHandler(async (req, res) => {
    const rows = await Booking.find().populate('customer', 'name').populate('provider', 'name').sort({ createdAt: -1 });
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Tracking', 'Service', 'Category', 'Area', 'Customer', 'Provider', 'Status', 'Amount', 'Paid', 'Created'];
    const lines = rows.map((b) =>
      [b.trackingNumber, b.serviceTitle, b.category, b.area, b.customer?.name, b.provider?.name, b.status, b.amount, b.paid ? 'Yes' : 'No', b.createdAt.toISOString()].map(esc).join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sahulat-bookings.csv"');
    res.send([header.join(','), ...lines].join('\n'));
  })
);

module.exports = router;
