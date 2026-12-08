const express = require('express');
const router = express.Router();
const newsController = require('../controllers/newsController');

router.get('/district', newsController.getLiveDistrictNews);

module.exports = router;
