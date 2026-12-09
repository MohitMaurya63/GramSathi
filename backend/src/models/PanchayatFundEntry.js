const mongoose = require('mongoose');

const panchayatFundEntrySchema = new mongoose.Schema({
  entryType: {
    type: String,
    enum: ['grant_received', 'expenditure'],
    required: true,
    index: true,
  },
  title: { type: String, required: true, trim: true },
  schemeSource: {
    type: String,
    trim: true,
    default: '15th Finance Commission',
  },
  amount: { type: Number, required: true, min: 0 },
  referenceNo: { type: String, trim: true, default: '' },
  entryDate: { type: Date, default: Date.now },
  financialYear: { type: String, trim: true, default: '', index: true },
  voucherUrl: { type: String, trim: true, default: '' },
  remarks: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '' },
  village: { type: String, trim: true, default: '', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

panchayatFundEntrySchema.index({ state: 1, district: 1, village: 1, entryDate: -1 });

module.exports = mongoose.model('PanchayatFundEntry', panchayatFundEntrySchema);
