const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, trim: true, minlength: 2, maxlength: 50 },
  mobile: { type: String, unique: true, sparse: true, trim: true },
  email: { type: String, required: [true, 'Email is required'], unique: true, trim: true, lowercase: true },
  password: { type: String },
  role: { type: String, enum: ['user', 'provider', 'ward_member', 'sachiv', 'panchayat_admin', 'block_admin', 'district_admin', 'state_admin', 'lekhpal', 'csc_operator', 'krishi_expert', 'health_worker', 'admin', 'super_admin'], default: 'user', index: true },
  permissions: [{ type: String }],
  wardNumber: { type: String, trim: true, default: '', index: true },
  village: { type: String, trim: true, index: true },
  block: { type: String, trim: true, index: true },
  district: { type: String, trim: true, index: true },
  state: { type: String, trim: true, index: true },
  profileImage: { type: String },
  status: { type: String, enum: ['active', 'suspended', 'blocked', 'inactive', 'banned', 'pending'], default: 'active' },
  otp: { type: String },
  otpExpires: { type: Date },
  refreshToken: { type: String },
  fcmTokens: [{ type: String }],
  notificationPreferences: {
    push: { type: Boolean, default: true },
    sms: { type: Boolean, default: true },
    email: { type: Boolean, default: true }
  },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }
  },
  bookmarkedSchemes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'GovernmentScheme' }],
  verification: {
    requestedRole: {
      type: String,
      enum: ['provider', 'ward_member', 'sachiv', 'panchayat_admin', 'block_admin', 'district_admin', 'state_admin', 'lekhpal', 'csc_operator', 'krishi_expert', 'health_worker'],
      default: 'provider'
    },
    aadhaarCard: { type: String },
    panCard: { type: String },
    officialIdDoc: { type: String },
    status: { 
      type: String, 
      enum: ['unsubmitted', 'pending', 'approved', 'rejected', 'suspended'], 
      default: 'unsubmitted',
      index: true 
    },
    rejectionReason: { type: String },
    verifiedAt: { type: Date }
  },
  providerRating: { type: Number, default: 0 },
  providerRatingCount: { type: Number, default: 0 }
}, { timestamps: true });

// Pre-save password hashing middleware
UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Text Index
UserSchema.index({ name: 'text', village: 'text', block: 'text', district: 'text', state: 'text' });

// Compound Index
UserSchema.index({ email: 1, status: 1 });
UserSchema.index({ mobile: 1, status: 1 });
UserSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', UserSchema);
