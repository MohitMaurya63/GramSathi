const mongoose = require('mongoose');

const panchayatComplaintSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reporterName: { type: String, trim: true, default: '' },
  reporterMobile: { type: String, trim: true, default: '' },
  category: { type: String, required: true, trim: true },
  state: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '', index: true },
  village: { type: String, required: true, trim: true, index: true },
  wardNumber: { type: String, trim: true, default: '', index: true },
  description: { type: String, required: true, trim: true },
  photo: { type: String, default: '' },
  gps: {
    lat: { type: Number },
    lng: { type: Number },
  },
  status: {
    type: String,
    enum: ['Submitted', 'In Progress', 'Resolved'],
    default: 'Submitted',
    index: true,
  },
  wardVerification: {
    verified: { type: Boolean, default: false },
    remark: { type: String, trim: true, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedByName: { type: String, trim: true, default: '' },
    verifiedAt: { type: Date },
  },
  officerRemark: { type: String, trim: true, default: '' },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolvedAt: { type: Date },
  citizenRating: { type: Number, min: 1, max: 5, default: null },
  citizenFeedback: { type: String, trim: true, default: '' },
  reopenCount: { type: Number, default: 0 },
  reopenedAt: { type: Date },
  escalationLevel: { type: Number, enum: [0, 1, 2], default: 0, index: true }, // 0=Panchayat, 1=BDO, 2=DM
  escalatedAt: { type: Date },
}, { timestamps: true });

panchayatComplaintSchema.index({ state: 1, district: 1, village: 1, status: 1 });

module.exports = mongoose.model('PanchayatComplaint', panchayatComplaintSchema);
