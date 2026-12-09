const mongoose = require('mongoose');

const gramSabhaMeetingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  agenda: { type: String, trim: true, default: '' },
  meetingDate: { type: Date, required: true },
  venue: { type: String, trim: true, default: 'Panchayat Bhawan' },
  resolutions: { type: String, trim: true, default: '' },
  attendanceCount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['Scheduled', 'Completed', 'Cancelled'],
    default: 'Scheduled',
    index: true,
  },
  state: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '' },
  village: { type: String, required: true, trim: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

gramSabhaMeetingSchema.index({ state: 1, district: 1, village: 1, meetingDate: -1 });

module.exports = mongoose.model('GramSabhaMeeting', gramSabhaMeetingSchema);
