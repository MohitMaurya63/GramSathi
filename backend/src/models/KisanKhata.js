const mongoose = require('mongoose');

const kisanKhataSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['expense', 'income'], required: true },
  category: { type: String, required: true, trim: true },
  crop: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: String, required: true },
  note: { type: String, default: '', trim: true },
}, { timestamps: true });

module.exports = mongoose.model('KisanKhata', kisanKhataSchema);
