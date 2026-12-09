const mongoose = require('mongoose');

const wardSurveySchema = new mongoose.Schema({
  headName: { type: String, required: true, trim: true },
  mobile: { type: String, trim: true, default: '' },
  wardNumber: { type: String, trim: true, default: '', index: true },
  familyMembers: { type: Number, default: 1, min: 1 },
  rationCardType: {
    type: String,
    enum: ['AAY', 'PHH', 'APL', 'None'],
    default: 'PHH',
  },
  schemes: [{ type: String, trim: true }],
  eligibilityStatus: {
    type: String,
    enum: ['Eligible', 'Enrolled', 'Pending Verification', 'Not Eligible'],
    default: 'Eligible',
    index: true,
  },
  remarks: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '' },
  district: { type: String, trim: true, default: '', index: true },
  block: { type: String, trim: true, default: '' },
  village: { type: String, required: true, trim: true, index: true },
  surveyedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  surveyedByName: { type: String, trim: true, default: '' },
}, { timestamps: true });

wardSurveySchema.index({ village: 1, wardNumber: 1, createdAt: -1 });

module.exports = mongoose.model('WardSurvey', wardSurveySchema);
