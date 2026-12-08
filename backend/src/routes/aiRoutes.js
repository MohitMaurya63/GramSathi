const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const aiController = require('../controllers/aiController');
const optionalAuth = require('../middleware/optionalAuth');

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Too many AI requests. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// AI features accessible without login (optionalAuth — attaches user data if logged in)
router.post('/chat', aiLimiter, optionalAuth, aiController.chatAssistant);
router.post('/diagnose', aiLimiter, optionalAuth, aiController.diagnoseCrop);
router.get('/nearby-shops', optionalAuth, aiController.getNearbyAgriShops);
router.get('/crops', optionalAuth, aiController.getLiveCrops);

module.exports = router;
