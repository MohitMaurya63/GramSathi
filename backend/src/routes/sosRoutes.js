const express = require('express');
const router = express.Router();
const sosController = require('../controllers/sosController');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');

// Trigger SOS — works with or without login (optionalAuth)
router.post('/sos', optionalAuth, sosController.triggerSOS);

// Get SOS logs — requires login
router.get('/sos/logs', auth, sosController.getSOSLogs);

// Update SOS status — admin only (enforced in controller)
router.put('/sos/:id/status', auth, sosController.updateSOSStatus);

module.exports = router;
