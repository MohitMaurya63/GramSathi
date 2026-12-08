const express = require('express');
const router = express.Router();
const FuelService = require('../services/FuelService');
const FuelCityCache = require('../models/FuelCityCache');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

// GET /api/fuel?district=Gonda&state=Uttar%20Pradesh
router.get('/', async (req, res) => {
  try {
    const requestedDistrict = (req.query.district || '').trim() || 'Lucknow';
    const state = (req.query.state || '').trim();
    const data = await FuelService.getDistrictFuelPrice(requestedDistrict, { state });
    return res.status(200).json(data);
  } catch (err) {
    console.error('[GET /api/fuel] Error:', err.message);
    return res.status(err.status === 429 ? 503 : 502).json({
      message: 'Fuel price service temporarily unavailable',
    });
  }
});

// GET /api/fuel/cache (Admin/SuperAdmin read-only DB cache inspector — 0 upstream API calls)
router.get('/cache', auth, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const rows = await FuelCityCache.find({}).sort({ fetchedAt: -1 }).lean();
    return res.status(200).json({ data: rows });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
