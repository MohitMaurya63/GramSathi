const mongoose = require('mongoose');

const blockInspectionSchema = new mongoose.Schema({
  village: { type: String, required: true, trim: true, index: true },
  inspectionType: {
    type: String,
    enum: ['Vikas Karya', 'School / Anganwadi', 'Panchayat Bhawan', 'Sanitation / Water', 'PDS / Ration', 'Other'],
    default: 'Vikas Karya',
  },
  visitDate: { type: Date, default: Date.now },
  findings: { type: String, required: true, trim: true },
  actionRequired: { type: String, trim: true, default: '' },
  rating: {
    type: String,
    enum: ['Satisfactory', 'Needs Improvement', 'Critical'],
    default: 'Satisfactory',
  },
  photo: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '' },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '', index: true },
  inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  inspectedByName: { type: String, trim: true, default: '' },
}, { timestamps: true });

blockInspectionSchema.index({ district: 1, block: 1, visitDate: -1 });

module.exports = mongoose.model('BlockInspection', blockInspectionSchema);
