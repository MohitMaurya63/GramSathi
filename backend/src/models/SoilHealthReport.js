const mongoose = require('mongoose');

const soilHealthReportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fieldName: { type: String, required: true, trim: true },
  date: { type: String, required: true },
  cropId: { type: String, default: 'wheat', trim: true },
  cropName: { type: String, required: true, trim: true },
  area: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'bigha', trim: true },
  acres: { type: Number, required: true, min: 0 },
  soilPh: { type: Number, required: true },
  soilN: { type: String, enum: ['low', 'medium', 'high'], required: true },
  soilP: { type: String, enum: ['low', 'medium', 'high'], required: true },
  soilK: { type: String, enum: ['low', 'medium', 'high'], required: true },
  ureaKg: { type: Number, required: true, min: 0 },
  dapKg: { type: Number, required: true, min: 0 },
  mopKg: { type: Number, required: true, min: 0 },
  fymTon: { type: Number, required: true, min: 0 },
  estimatedCost: { type: Number, default: 0, min: 0 },
  amendment: { type: String, default: '' },
  phAdvice: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('SoilHealthReport', soilHealthReportSchema);
