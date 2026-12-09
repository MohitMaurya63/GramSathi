const mongoose = require('mongoose');

const CitizenServiceLogSchema = new mongoose.Schema({
  logType: {
    type: String,
    enum: ['csc_application', 'crop_query'],
    required: true,
    index: true
  },
  citizenName: { type: String, trim: true, required: true },
  citizenMobile: { type: String, trim: true },
  schemeOrCrop: { type: String, trim: true, required: true },
  details: { type: String, trim: true },
  documents: [{
    url: { type: String, trim: true },
    name: { type: String, trim: true },
  }],
  expertReply: { type: String, trim: true },
  status: {
    type: String,
    enum: ['Submitted', 'In Review', 'Approved', 'Completed', 'Rejected'],
    default: 'Submitted',
    index: true
  },
  village: { type: String, trim: true, index: true },
  block: { type: String, trim: true },
  district: { type: String, trim: true, index: true },
  state: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('CitizenServiceLog', CitizenServiceLogSchema);
