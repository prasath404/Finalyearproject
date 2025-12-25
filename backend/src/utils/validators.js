const { body, param, query, validationResult } = require('express-validator');

// Validation error handler
exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// User registration validation
exports.validateRegistration = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2-100 characters'),
  
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Please enter a valid 10-digit Indian phone number'),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  
  body('role')
    .optional()
    .isIn(['farmer', 'buyer', 'admin']).withMessage('Invalid role'),
  
  body('location.district')
    .trim()
    .notEmpty().withMessage('District is required'),
  
  body('location.pincode')
    .trim()
    .notEmpty().withMessage('Pincode is required')
    .matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
  
  body('preferredLanguage')
    .optional()
    .isIn(['ta', 'en']).withMessage('Language must be ta or en')
];

// Login validation
exports.validateLogin = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Please enter a valid phone number'),
  
  body('password')
    .notEmpty().withMessage('Password is required')
];

// Listing creation validation
exports.validateListing = [
  body('cropType')
    .notEmpty().withMessage('Crop type is required')
    .isIn(['Paddy Straw', 'Husk', 'Sugarcane Bagasse', 'Cotton Stalks', 'Other'])
    .withMessage('Invalid crop type'),
  
  body('quantity')
    .isFloat({ min: 0.1 }).withMessage('Quantity must be at least 0.1 tons'),
  
  body('pricePerTon')
    .isFloat({ min: 0 }).withMessage('Price must be positive'),
  
  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
];

// Pool creation validation
exports.validatePool = [
  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Date must be in the future');
      }
      return true;
    }),
  
  body('route.from')
    .trim()
    .notEmpty().withMessage('Starting location is required'),
  
  body('route.to')
    .trim()
    .notEmpty().withMessage('Destination is required'),
  
  body('route.fromPincode')
    .trim()
    .matches(/^\d{6}$/).withMessage('Invalid pincode'),
  
  body('capacity')
    .isInt({ min: 2, max: 6 }).withMessage('Capacity must be between 2-6'),
  
  body('estimatedCost')
    .isFloat({ min: 0 }).withMessage('Estimated cost must be positive')
];

// Post creation validation
exports.validatePost = [
  body('content')
    .trim()
    .notEmpty().withMessage('Post content is required')
    .isLength({ max: 2000 }).withMessage('Content cannot exceed 2000 characters'),
  
  body('category')
    .optional()
    .isIn(['Question', 'Tip', 'Success Story', 'Market Update', 'General'])
    .withMessage('Invalid category')
];

// Comment validation
exports.validateComment = [
  body('text')
    .trim()
    .notEmpty().withMessage('Comment text is required')
    .isLength({ max: 500 }).withMessage('Comment cannot exceed 500 characters')
];

// MongoDB ObjectId validation
exports.validateObjectId = [
  param('id')
    .isMongoId().withMessage('Invalid ID format')
];

// Pincode query validation
exports.validatePincodeQuery = [
  query('pincode')
    .optional()
    .matches(/^\d{6}$/).withMessage('Invalid pincode format')
];
