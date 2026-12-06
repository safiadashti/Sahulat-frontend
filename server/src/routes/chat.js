const express = require('express');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { emitToUser, emitToRole } = require('../utils/realtime');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect);

// Customer / Provider: my own support thread
router.get(
  '/mine',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'admin') return res.status(400).json({ message: 'Admins use /threads' });
    const messages = await Message.find({ thread: req.user._id }).sort({ createdAt: 1 }).limit(300);
    res.json({ messages });
  })
);

// Admin: list all threads with last message and unread counts
router.get(
  '/threads',
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admins only' });
    const rows = await Message.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$thread',
          last: { $first: '$text' },
          lastAt: { $first: '$createdAt' },
          unread: { $sum: { $cond: [{ $and: [{ $ne: ['$senderRole', 'admin'] }, { $eq: ['$readByAdmin', false] }] }, 1, 0] } },
        },
      },
      { $sort: { lastAt: -1 } },
    ]);
    const users = await User.find({ _id: { $in: rows.map((r) => r._id) } }).select('name role email phone');
    const map = Object.fromEntries(users.map((u) => [String(u._id), u]));
    res.json({
      threads: rows.map((r) => ({ thread: r._id, user: map[String(r._id)] || null, last: r.last, lastAt: r.lastAt, unread: r.unread })),
    });
  })
);

// Admin: read one thread (marks as read)
router.get(
  '/threads/:id',
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admins only' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Bad id' });
    await Message.updateMany({ thread: req.params.id, readByAdmin: false }, { readByAdmin: true });
    const messages = await Message.find({ thread: req.params.id }).sort({ createdAt: 1 }).limit(300);
    const user = await User.findById(req.params.id).select('name role email phone');
    res.json({ messages, user });
  })
);

// Send a message. Customers/providers always write to their own thread; admin must give threadId.
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Message is empty' });
    let thread = req.user._id;
    if (req.user.role === 'admin') {
      if (!mongoose.isValidObjectId(req.body.threadId)) return res.status(400).json({ message: 'threadId required' });
      thread = req.body.threadId;
    }
    const msg = await Message.create({
      thread,
      sender: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: text.slice(0, 2000),
      readByAdmin: req.user.role === 'admin',
    });
    if (req.user.role === 'admin') emitToUser(thread, 'chat:message', msg);
    else {
      emitToUser(req.user._id, 'chat:message', msg);
      emitToRole('admin', 'chat:message', msg);
    }
    res.status(201).json({ message: msg });
  })
);

module.exports = router;
