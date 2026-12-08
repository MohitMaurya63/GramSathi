const mongoose = require('mongoose');

const ServiceCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Service name is required'], trim: true },
    hindiName: { type: String, trim: true, default: '' },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    icon: { type: String, default: 'Wrench', trim: true },
    color: {
      type: String,
      enum: ['emerald', 'amber', 'sky', 'indigo', 'rose', 'violet', 'orange'],
      default: 'emerald'
    },
    rateUnit: {
      type: String,
      enum: ['/hr', '/day', '/visit', '/fixed'],
      default: '/visit'
    },
    description: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceCategory', ServiceCategorySchema);
