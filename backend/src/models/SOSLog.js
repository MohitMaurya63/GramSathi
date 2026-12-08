const mongoose = require('mongoose');

const SOSLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  userName: { type: String, default: 'Anonymous' },
  userMobile: { type: String, default: null },
  userVillage: { type: String, default: 'Unknown' },
  userDistrict: { type: String, default: 'Unknown' },
  latitude: { type: Number, default: 0 },
  longitude: { type: Number, default: 0 },
  address: { type: String, default: '' },
  status: {
    type: String,
    enum: ['sent', 'acknowledged', 'resolved', 'false_alarm'],
    default: 'sent'
  },
  smsSentTo: [{ type: String }],       // Phone numbers SMS was sent to
  smsStatus: { type: String, default: 'pending' }, // 'sent', 'failed', 'simulated'
  respondersNotified: { type: Number, default: 0 },
  resolvedAt: { type: Date },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String }
}, { timestamps: true });

SOSLogSchema.index({ createdAt: -1 });
SOSLogSchema.index({ userDistrict: 1 });
SOSLogSchema.index({ status: 1 });

module.exports = mongoose.model('SOSLog', SOSLogSchema);
