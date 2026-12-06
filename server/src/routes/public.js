const express = require('express');
const Booking = require('../models/Booking');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// GET /api/public/track/:trackingNumber  (QR target; limited info only, no personal data)
router.get(
  '/track/:trackingNumber',
  asyncHandler(async (req, res) => {
    const b = await Booking.findOne({ trackingNumber: String(req.params.trackingNumber).toUpperCase() });
    if (!b) return res.status(404).json({ message: 'Tracking number not found' });
    res.json({
      trackingNumber: b.trackingNumber,
      serviceTitle: b.serviceTitle,
      category: b.category,
      status: b.status,
      history: b.history.map((h) => ({ status: h.status, at: h.at })),
    });
  })
);

module.exports = router;
