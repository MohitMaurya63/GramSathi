const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');

router.get('/states', locationController.getStates);
router.get('/districts', locationController.getDistricts);
router.get('/blocks', locationController.getBlocks);
router.get('/villages', locationController.getVillages);
router.get('/hierarchy', locationController.getHierarchy);
router.get('/search', locationController.searchLocations);
router.get('/availability', locationController.getAvailability);

module.exports = router;
