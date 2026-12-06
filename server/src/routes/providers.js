const express = require('express');
const User = require('../models/User');
const { protect, restrict } = require('../middleware/auth');
const { upload, storeFile } = require('../utils/upload');
const notify = require('../utils/notify');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Provider applies with documents (Multer). Field name: documents (up to 5 files)
router.post(
  '/apply',
  protect,
  restrict('provider'),
  (req, res, next) =>
    upload.array('documents', 5)(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message });
      next();
    }),
  asyncHandler(async (req, res) => {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Please upload at least one document (CNIC, certificate...)' });
    }
    const docs = [];
    for (const f of req.files) {
      docs.push({ name: f.originalname, url: await storeFile(f) });
    }
    req.user.documents.push(...docs);
    req.user.verificationStatus = 'pending';
    req.user.rejectionReason = undefined;
    if (req.body.category) req.user.category = req.body.category;
    if (req.body.bio) req.user.bio = req.body.bio;
    await req.user.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const a of admins) {
      await notify(a._id, 'New provider application', `${req.user.name} applied for verification`);
    }
    res.json({ message: 'Application submitted', verificationStatus: 'pending', documents: req.user.documents.length });
  })
);

// Admin: list providers (filter by status)
router.get(
  '/',
  protect,
  restrict('admin'),
  asyncHandler(async (req, res) => {
    const filter = { role: 'provider' };
    if (req.query.status) filter.verificationStatus = req.query.status;
    const providers = await User.find(filter).sort({ createdAt: -1 });
    res.json({ providers });
  })
);

// Admin: verify or reject
router.patch(
  '/:id/verify',
  protect,
  restrict('admin'),
  asyncHandler(async (req, res) => {
    const { decision, reason } = req.body; // 'verified' | 'rejected'
    if (!['verified', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'verified' or 'rejected'" });
    }
    const p = await User.findOne({ _id: req.params.id, role: 'provider' });
    if (!p) return res.status(404).json({ message: 'Provider not found' });
    p.verificationStatus = decision;
    p.rejectionReason = decision === 'rejected' ? reason || 'Documents not acceptable' : undefined;
    await p.save();
    await notify(
      p._id,
      decision === 'verified' ? 'You are verified!' : 'Application rejected',
      decision === 'verified'
        ? 'Congratulations, you now have the Verified badge and can accept jobs.'
        : p.rejectionReason
    );
    res.json({ provider: p });
  })
);

module.exports = router;
