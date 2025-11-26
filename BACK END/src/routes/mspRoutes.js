const express = require('express');
const router = express.Router();
const {
  predictMSP,
  getHistory,
  getStats
} = require('../controllers/mspController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const { uploadImageMemory, handleUploadError } = require('../middlewares/uploadMiddleware');

// Farmer routes
router.post('/predict', protect, authorize('farmer'), uploadImageMemory, handleUploadError, predictMSP);
router.get('/history', protect, getHistory);

// Admin routes
router.get('/stats', protect, authorize('admin'), getStats);

module.exports = router;
