const express = require('express');
const router = express.Router();
const FuelService = require('../services/FuelService');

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

module.exports = router;
