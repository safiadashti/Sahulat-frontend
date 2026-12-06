const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken, protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  area: u.area,
  role: u.role,
  wallet: u.wallet,
  category: u.category,
  bio: u.bio,
  verificationStatus: u.verificationStatus,
  rejectionReason: u.rejectionReason,
  ratingAvg: u.ratingAvg,
  ratingCount: u.ratingCount,
});

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone, area, role, inviteCode, category } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const wanted = ['customer', 'provider', 'admin'].includes(role) ? role : 'customer';

    // Admin sign-up only with the invite code
    if (wanted === 'admin') {
      if (!process.env.ADMIN_INVITE_CODE || inviteCode !== process.env.ADMIN_INVITE_CODE) {
        return res.status(403).json({ message: 'Invalid admin invite code' });
      }
    }
    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) return res.status(409).json({ message: 'An account with this email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hash,
      phone,
      area,
      role: wanted,
      wallet: wanted === 'customer' ? 5000 : 0, // demo starting balance
      category: wanted === 'provider' ? category : undefined,
      verificationStatus: wanted === 'provider' ? 'none' : 'none',
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

// PUT /api/auth/me  (profile update, never role/wallet)
router.put(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const { name, phone, area, bio, category } = req.body;
    if (name) req.user.name = name;
    if (phone !== undefined) req.user.phone = phone;
    if (area !== undefined) req.user.area = area;
    if (req.user.role === 'provider') {
      if (bio !== undefined) req.user.bio = bio;
      if (category) req.user.category = category;
    }
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  })
);

module.exports = router;
module.exports.publicUser = publicUser;
