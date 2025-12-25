const express = require('express');
const router = express.Router();
const {
  createPool,
  getNearbyPools,
  joinPool,
  leavePool,
  getMyPools,
  updatePoolStatus
} = require('../controllers/poolingController');
const {
  createOptimizedPool,
  optimizePool,
  joinPoolOptimized,
  getNearbyPoolsOptimized,
  autoMatchPools,
  getPoolDetails
} = require('../controllers/advancedPoolingController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const {
  validatePool,
  validateObjectId,
  validatePincodeQuery,
  handleValidationErrors
} = require('../utils/validators');

// All pooling routes require authentication and farmer role
router.use(protect, authorize('farmer'));

// Legacy routes (kept for backward compatibility)
router.post('/create', validatePool, handleValidationErrors, createPool);
router.get('/nearby', validatePincodeQuery, handleValidationErrors, getNearbyPools);
router.post('/join/:id', validateObjectId, handleValidationErrors, joinPool);
router.delete('/leave/:id', validateObjectId, handleValidationErrors, leavePool);
router.get('/my-pools', getMyPools);
router.put('/status/:id', validateObjectId, handleValidationErrors, updatePoolStatus);

// Advanced optimized routes
router.post('/create-optimized', validatePool, handleValidationErrors, createOptimizedPool);
router.post('/optimize/:id', validateObjectId, handleValidationErrors, optimizePool);
router.post('/join-optimized/:id', validateObjectId, handleValidationErrors, joinPoolOptimized);
router.get('/nearby-optimized', validatePincodeQuery, handleValidationErrors, getNearbyPoolsOptimized);
router.get('/auto-match', autoMatchPools);
router.get('/details/:id', validateObjectId, handleValidationErrors, getPoolDetails);

module.exports = router;
