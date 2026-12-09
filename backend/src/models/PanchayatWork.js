const mongoose = require('mongoose');

const panchayatWorkSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    trim: true,
    default: 'Road / Kharanja',
  },
  description: { type: String, trim: true, default: '' },
  imageUrl: { type: String, trim: true, default: '' },
  photos: { type: [String], default: [] },
  budget: { type: Number, default: 0 },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  status: {
    type: String,
    enum: ['Planned', 'Ongoing', 'Completed'],
    default: 'Ongoing',
    index: true,
  },
  state: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '', index: true },
  village: { type: String, required: true, trim: true, index: true },
  wardNumber: { type: String, trim: true, default: '' },
  gps: {
    lat: { type: Number },
    lng: { type: Number },
  },
  startDate: { type: Date },
  expectedEndDate: { type: Date },
  socialAudit: {
    verifiedCount: { type: Number, default: 0 },
    flaggedCount: { type: Number, default: 0 },
    lastRemark: { type: String, trim: true, default: '' },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

panchayatWorkSchema.index({ state: 1, district: 1, village: 1, status: 1 });

module.exports = mongoose.model('PanchayatWork', panchayatWorkSchema);
