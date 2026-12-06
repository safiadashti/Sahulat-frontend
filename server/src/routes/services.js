const express = require('express');
const Service = require('../models/Service');
const User = require('../models/User');
const { protect, restrict } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Public: list services (optional ?category=&q=)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { active: true };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.q) filter.title = { $regex: String(req.query.q).slice(0, 50), $options: 'i' };
    const services = await Service.find(filter).sort({ category: 1, title: 1 });
    res.json({ services });
  })
);

// Public: verified providers (for the "Verified" badge listing)
router.get(
  '/providers/verified',
  asyncHandler(async (req, res) => {
    const filter = { role: 'provider', verificationStatus: 'verified' };
    if (req.query.category) filter.category = req.query.category;
    const providers = await User.find(filter).select('name category area bio ratingAvg ratingCount');
    res.json({ providers });
  })
);

// Admin: create / update / delete services
router.post(
  '/',
  protect,
  restrict('admin'),
  asyncHandler(async (req, res) => {
    const { title, titleUr, category, description, price, image } = req.body;
    if (!title || !category || price === undefined) {
      return res.status(400).json({ message: 'title, category and price are required' });
    }
    const s = await Service.create({ title, titleUr, category, description, price: Number(price), image });
    res.status(201).json({ service: s });
  })
);

router.put(
  '/:id',
  protect,
  restrict('admin'),
  asyncHandler(async (req, res) => {
    const allowed = ['title', 'titleUr', 'category', 'description', 'price', 'image', 'active'];
    const update = {};
    allowed.forEach((k) => req.body[k] !== undefined && (update[k] = req.body[k]));
    const s = await Service.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!s) return res.status(404).json({ message: 'Service not found' });
    res.json({ service: s });
  })
);

router.delete(
  '/:id',
  protect,
  restrict('admin'),
  asyncHandler(async (req, res) => {
    await Service.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  })
);

module.exports = router;
