const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const auth = require('../middleware/auth');

router.post('/', auth, businessController.createBusiness);
router.get('/', businessController.getBusinesses);
router.delete('/:id', auth, businessController.deleteBusiness);

module.exports = router;
