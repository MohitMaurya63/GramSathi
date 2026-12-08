const express = require('express');
const router = express.Router();
const cropAdvisoryController = require('../controllers/cropAdvisoryController');
const auth = require('../middleware/auth');

router.get('/', auth, cropAdvisoryController.getAdvisory);

module.exports = router;
