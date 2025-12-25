const express = require('express');
const router = express.Router();
const {
  calculateFertilizer,
  getWeather,
  getWeatherForecast,
  getCultivationTips
} = require('../controllers/utilsController');

// All utility routes are public
router.post('/fertilizer-calculator', calculateFertilizer);
router.get('/weather', getWeather);
router.get('/weather/forecast', getWeatherForecast);
router.get('/cultivation-tips', getCultivationTips);

module.exports = router;
