const mongoose = require('mongoose');

const BusinessListingSchema = new mongoose.Schema({
  businessName: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true },
  ownerName: { type: String, required: true, trim: true },
  village: { type: String, required: true, trim: true, index: true },
  district: { type: String, required: true, trim: true, index: true },
  state: { type: String, required: true, trim: true, index: true },
  description: { type: String, required: true },
  imageUrl: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });

// Text search support
BusinessListingSchema.index({ businessName: 'text', description: 'text' });

module.exports = mongoose.model('BusinessListing', BusinessListingSchema);
