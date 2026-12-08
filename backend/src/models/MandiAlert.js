const mongoose = require('mongoose');

const MandiAlertSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  cropName: { type: String, required: true, trim: true, index: true },
  targetPrice: { type: Number, required: true },
  alertType: { type: String, enum: ['above', 'below'], required: true },
  status: { type: String, enum: ['active', 'triggered'], default: 'active', index: true }
}, { timestamps: true });

module.exports = mongoose.model('MandiAlert', MandiAlertSchema);
