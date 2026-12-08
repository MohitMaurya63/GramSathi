const mongoose = require('mongoose');

const FuelCityCacheSchema = new mongoose.Schema({
  rateCityKey: { type: String, required: true, unique: true, lowercase: true, trim: true },
  rateCity: { type: String, required: true, trim: true },
  petrol: { type: Number, default: null },
  diesel: { type: Number, default: null },
  unit: { type: String, default: 'INR/L' },
  priceDate: { type: String, default: null },
  fetchedAt: { type: Date, required: true, default: Date.now },
  cycleKey: { type: String, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('FuelCityCache', FuelCityCacheSchema);
