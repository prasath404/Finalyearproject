const express = require('express');
const router = express.Router();
const {
  createListing,
  getListings,
  getListing,
  getMyListings,
  updateListingStatus,
  deleteListing,
  getMarketplaceStats
} = require('../controllers/marketplaceController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const {
  validateListing,
  validateObjectId,
  handleValidationErrors
} = require('../utils/validators');

// Public routes
router.get('/feed', optionalAuth, getListings);
router.get('/:id', validateObjectId, handleValidationErrors, optionalAuth, getListing);

// Farmer routes
router.post('/create', protect, authorize('farmer'), validateListing, handleValidationErrors, createListing);
router.get('/my/listings', protect, authorize('farmer'), getMyListings);
router.put('/status/:id', protect, authorize('farmer'), validateObjectId, handleValidationErrors, updateListingStatus);
router.delete('/:id', protect, authorize('farmer'), validateObjectId, handleValidationErrors, deleteListing);

// Admin routes
router.get('/admin/stats', protect, authorize('admin'), getMarketplaceStats);

module.exports = router;
