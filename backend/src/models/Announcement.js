const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true, trim: true },
  type: { type: String, enum: ['notice', 'announcement', 'public_info'], default: 'announcement', index: true },
  state: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '' },
  village: { type: String, trim: true, default: '', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true, index: true },
  expiryDate: { type: Date }
}, { timestamps: true });

// Compound index for listing active announcements filtered by target panchayat/village
AnnouncementSchema.index({ isActive: 1, expiryDate: 1, state: 1, district: 1, village: 1 });

module.exports = mongoose.model('Announcement', AnnouncementSchema);
