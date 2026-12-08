const express = require('express');
const router = express.Router();
const KisanKhata = require('../models/KisanKhata');
const SoilHealthReport = require('../models/SoilHealthReport');
const SystemConfig = require('../models/SystemConfig');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

const DEFAULT_FERTILIZER_RATES = {
  ureaBagPrice: 266.5,  // 45kg bag
  dapBagPrice: 1350,    // 50kg bag
  mopBagPrice: 1650,    // 50kg bag
  ureaPerKg: +(266.5 / 45).toFixed(2),
  dapPerKg: +(1350 / 50).toFixed(2),
  mopPerKg: +(1650 / 50).toFixed(2),
  source: 'Govt Subsidized MRP (Default)'
};

// GET /api/khata/fertilizer-rates — Public live fertilizer MRP rates
router.get('/fertilizer-rates', asyncHandler(async (req, res) => {
  const cfg = await SystemConfig.findOne({ key: 'fertilizer_mrp_rates' }).lean();
  const val = cfg?.value || {};
  const ureaBagPrice = Number(val.ureaBagPrice) > 0 ? Number(val.ureaBagPrice) : DEFAULT_FERTILIZER_RATES.ureaBagPrice;
  const dapBagPrice = Number(val.dapBagPrice) > 0 ? Number(val.dapBagPrice) : DEFAULT_FERTILIZER_RATES.dapBagPrice;
  const mopBagPrice = Number(val.mopBagPrice) > 0 ? Number(val.mopBagPrice) : DEFAULT_FERTILIZER_RATES.mopBagPrice;

  res.status(200).json({
    data: {
      ureaBagPrice,
      dapBagPrice,
      mopBagPrice,
      ureaPerKg: +(ureaBagPrice / 45).toFixed(2),
      dapPerKg: +(dapBagPrice / 50).toFixed(2),
      mopPerKg: +(mopBagPrice / 50).toFixed(2),
      source: val.source || (cfg ? 'Admin Live Config' : DEFAULT_FERTILIZER_RATES.source),
      updatedAt: cfg?.updatedAt || null
    }
  });
}));

// PUT /api/khata/fertilizer-rates — Admin update live fertilizer MRP rates
router.put('/fertilizer-rates', auth, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const ureaBagPrice = Number(req.body.ureaBagPrice);
  const dapBagPrice = Number(req.body.dapBagPrice);
  const mopBagPrice = Number(req.body.mopBagPrice);
  if (!(ureaBagPrice > 0 && dapBagPrice > 0 && mopBagPrice > 0)) {
    return res.status(400).json({ message: 'Valid positive bag prices are required' });
  }
  const value = {
    ureaBagPrice,
    dapBagPrice,
    mopBagPrice,
    ureaPerKg: +(ureaBagPrice / 45).toFixed(2),
    dapPerKg: +(dapBagPrice / 50).toFixed(2),
    mopPerKg: +(mopBagPrice / 50).toFixed(2),
    source: req.body.source || 'Admin Live Config'
  };
  const updated = await SystemConfig.findOneAndUpdate(
    { key: 'fertilizer_mrp_rates' },
    { key: 'fertilizer_mrp_rates', value },
    { upsert: true, new: true }
  );
  res.status(200).json({ data: { ...value, updatedAt: updated.updatedAt } });
}));

// GET /api/khata/soil-reports — Get logged-in farmer's Soil Health reports
router.get('/soil-reports', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const reports = await SoilHealthReport.find({ user: userId }).sort({ createdAt: -1 }).limit(100);
  res.status(200).json({ data: reports });
}));

// POST /api/khata/soil-reports — Save a Soil Health report
router.post('/soil-reports', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const {
    fieldName, date, cropId, cropName, area, unit, acres,
    soilPh, soilN, soilP, soilK, ureaKg, dapKg, mopKg, fymTon,
    estimatedCost, amendment, phAdvice
  } = req.body;

  if (!fieldName || !date || !cropName) {
    return res.status(400).json({ message: 'Field name, date, and crop name are required' });
  }

  const report = await SoilHealthReport.create({
    user: userId,
    fieldName: String(fieldName).trim(),
    date,
    cropId: cropId || 'wheat',
    cropName,
    area: Number(area) || 0,
    unit: unit || 'bigha',
    acres: Number(acres) || 0,
    soilPh: Number(soilPh) || 7.0,
    soilN: soilN || 'medium',
    soilP: soilP || 'medium',
    soilK: soilK || 'medium',
    ureaKg: Number(ureaKg) || 0,
    dapKg: Number(dapKg) || 0,
    mopKg: Number(mopKg) || 0,
    fymTon: Number(fymTon) || 0,
    estimatedCost: Number(estimatedCost) || 0,
    amendment: amendment || '',
    phAdvice: phAdvice || ''
  });
  res.status(201).json({ data: report });
}));

// DELETE /api/khata/soil-reports/:id — Delete a Soil Health report owned by user
router.delete('/soil-reports/:id', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const deleted = await SoilHealthReport.findOneAndDelete({ _id: req.params.id, user: userId });
  if (!deleted) return res.status(404).json({ message: 'Soil report not found' });
  res.status(200).json({ message: 'Soil report deleted' });
}));

// GET /api/khata — Get logged-in farmer's Khata entries
router.get('/', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const entries = await KisanKhata.find({ user: userId }).sort({ createdAt: -1 }).limit(200);
  res.status(200).json({ data: entries });
}));

// POST /api/khata — Add a new Khata entry
router.post('/', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const { type, category, crop, amount, date, note } = req.body;
  if (!type || !category || !crop || !amount || !date) {
    return res.status(400).json({ message: 'Missing required Khata fields' });
  }
  const entry = await KisanKhata.create({
    user: userId,
    type,
    category,
    crop,
    amount: Number(amount),
    date,
    note: note || '',
  });
  res.status(201).json({ data: entry });
}));

// PUT /api/khata/:id — Update an existing Khata entry belonging to logged-in user
router.put('/:id', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const { type, category, crop, amount, date, note } = req.body;
  if (!type || !category || !crop || !(Number(amount) > 0) || !date) {
    return res.status(400).json({ message: 'Missing required Khata fields' });
  }
  const updated = await KisanKhata.findOneAndUpdate(
    { _id: req.params.id, user: userId },
    { type, category, crop, amount: Number(amount), date, note: note || '' },
    { new: true }
  );
  if (!updated) return res.status(404).json({ message: 'Entry not found' });
  res.status(200).json({ data: updated });
}));

// DELETE /api/khata/:id — Remove an entry belonging to logged-in user
router.delete('/:id', auth, asyncHandler(async (req, res) => {
  const userId = req.userData?.userId || req.user?.id || req.user?._id;
  const deleted = await KisanKhata.findOneAndDelete({ _id: req.params.id, user: userId });
  if (!deleted) return res.status(404).json({ message: 'Entry not found' });
  res.status(200).json({ message: 'Entry deleted' });
}));

module.exports = router;
