const express = require('express');
const router = express.Router();
const {
  createPost,
  getFeed,
  getPost,
  toggleLike,
  addComment,
  deleteComment,
  deletePost
} = require('../controllers/communityController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { uploadCommunityImage, handleUploadError } = require('../middlewares/uploadMiddleware');
const {
  validatePost,
  validateComment,
  validateObjectId,
  handleValidationErrors
} = require('../utils/validators');

// Public routes
router.get('/feed', optionalAuth, getFeed);
router.get('/posts/:id', validateObjectId, handleValidationErrors, optionalAuth, getPost);

// Protected routes
router.post('/posts', 
  protect, 
  uploadCommunityImage, 
  handleUploadError,
  validatePost, 
  handleValidationErrors, 
  createPost
);
router.post('/posts/:id/like', protect, validateObjectId, handleValidationErrors, toggleLike);
router.post('/posts/:id/comments', protect, validateObjectId, validateComment, handleValidationErrors, addComment);
router.delete('/posts/:postId/comments/:commentId', protect, deleteComment);
router.delete('/posts/:id', protect, validateObjectId, handleValidationErrors, deletePost);

module.exports = router;
