const mongoose = require('mongoose');

const DynamicServiceListingSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      required: [true, 'Service category is required'],
      index: true
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Listing title is required'], trim: true },
    providerName: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    rate: { type: Number, required: [true, 'Rate is required'], min: 0 },
    experienceYears: { type: Number, min: 0, default: 0 },
    description: { type: String, trim: true, default: '' },
    village: { type: String, required: [true, 'Village is required'], trim: true, index: true },
    block: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '', index: true },
    state: { type: String, trim: true, default: '', index: true },
    isAvailable: { type: Boolean, default: true, index: true },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
      index: true
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [81.961, 27.133] }
    }
  },
  { timestamps: true }
);

DynamicServiceListingSchema.index({ category: 1, status: 1, isAvailable: 1, district: 1, village: 1 });
DynamicServiceListingSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('DynamicServiceListing', DynamicServiceListingSchema);
