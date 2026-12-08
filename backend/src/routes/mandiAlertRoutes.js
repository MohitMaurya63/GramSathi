const express = require('express');
const router = express.Router();
const mandiAlertController = require('../controllers/mandiAlertController');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');

// GET is public (returns empty array if not logged in)
router.get('/', optionalAuth, mandiAlertController.getAlerts);
// POST and DELETE require login
router.post('/', auth, mandiAlertController.createAlert);
router.delete('/:id', auth, mandiAlertController.deleteAlert);

module.exports = router;
