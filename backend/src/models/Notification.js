const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['booking', 'system', 'scheme', 'alert', 'sos'], default: 'system', index: true },
  relatedId: { type: mongoose.Schema.Types.ObjectId },
  actionLink: { type: String, default: null }, // Frontend route to navigate on click
  isRead: { type: Boolean, default: false, index: true }
}, { timestamps: true });

// Compound Index
NotificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
