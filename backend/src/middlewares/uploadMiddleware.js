const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Create marketplace subdirectory
const marketplaceDir = path.join(uploadsDir, 'marketplace');
if (!fs.existsSync(marketplaceDir)) {
  fs.mkdirSync(marketplaceDir, { recursive: true });
}

// Disk storage for community images
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'community-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Disk storage for marketplace images
const marketplaceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, marketplaceDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'stubble-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Memory storage for MSP prediction (no disk storage)
const memoryStorage = multer.memoryStorage();

// File filter for images only
const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

// Upload middleware for MSP prediction (in-memory)
exports.uploadImageMemory = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: imageFilter
}).single('image');

// Upload middleware for community posts (disk storage)
exports.uploadCommunityImage = multer({
  storage: diskStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: imageFilter
}).single('image');

// Upload middleware for marketplace listings (multiple images)
exports.uploadMarketplaceImages = multer({
  storage: marketplaceStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per image
    files: 5 // Maximum 5 images
  },
  fileFilter: imageFilter
}).array('images', 5); // Allow up to 5 images

// Error handling wrapper
exports.handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum 5MB allowed'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`
    });
  } else if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};
