const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    area: { type: String, trim: true },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
    wallet: { type: Number, default: 0 }, // Sahulat Wallet (PKR, simulated)
    // Provider-only fields
    category: { type: String, trim: true },
    bio: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ['none', 'pending', 'verified', 'rejected'],
      default: 'none',
    },
    rejectionReason: { type: String },
    documents: [{ name: String, url: String, uploadedAt: { type: Date, default: Date.now } }],
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
