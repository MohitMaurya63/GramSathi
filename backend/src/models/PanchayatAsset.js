const mongoose = require('mongoose');

const panchayatAssetSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  assetType: {
    type: String,
    enum: ['Handpump / Water', 'Solar / Streetlight', 'School / Anganwadi', 'Panchayat Bhawan', 'Drainage / Culvert', 'Health Sub-Center', 'Other'],
    default: 'Handpump / Water',
  },
  wardNumber: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  condition: {
    type: String,
    enum: ['Working', 'Needs Repair', 'Non-Functional'],
    default: 'Working',
    index: true,
  },
  remarks: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '' },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '' },
  village: { type: String, required: true, trim: true, index: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

panchayatAssetSchema.index({ village: 1, condition: 1 });

module.exports = mongoose.model('PanchayatAsset', panchayatAssetSchema);
