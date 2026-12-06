const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    titleUr: { type: String },
    category: { type: String, required: true }, // Electrician, Plumber, Tutor, Appliance Repair, Health, Bills ...
    description: { type: String },
    price: { type: Number, required: true },
    image: { type: String },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Service || mongoose.model('Service', serviceSchema);
