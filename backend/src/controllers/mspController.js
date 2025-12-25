const MspLog = require('../models/MspLog');

// Mock ML model function (replace with actual TensorFlow.js or Python service)
const analyzePaddyQuality = async (imageBuffer) => {
  // This is a placeholder for actual ML model integration
  // In production, you would:
  // 1. Use TensorFlow.js for Node.js
  // 2. Call a Python microservice via HTTP
  // 3. Use Google Cloud Vision API for image analysis
  
  // Simulated analysis results
  return {
    brokenPercentage: Math.random() * 20, // 0-20%
    discoloration: Math.random() * 15, // 0-15%
    grainLength: 6 + Math.random() * 2 // 6-8mm
  };
};

// Government MSP rates (update periodically)
const govtMSPRates = {
  'Grade A': 2183, // per quintal (100kg)
  'Common': 2060,
  'Below Standard': 1800
};

// Determine grade based on quality metrics
const determineGrade = (metrics) => {
  const { brokenPercentage, discoloration } = metrics;
  
  if (brokenPercentage < 5 && discoloration < 5) {
    return 'Grade A';
  } else if (brokenPercentage < 10 && discoloration < 10) {
    return 'Common';
  } else {
    return 'Below Standard';
  }
};

// @desc    Predict MSP for rice/paddy
// @route   POST /api/msp/predict
// @access  Private (Farmer only)
exports.predictMSP = async (req, res) => {
  try {
    // Check if image was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image of rice/paddy'
      });
    }

    // Get image buffer (in-memory, not saved to disk)
    const imageBuffer = req.file.buffer;

    // Analyze image using ML model
    const qualityMetrics = await analyzePaddyQuality(imageBuffer);

    // Determine grade
    const grade = determineGrade(qualityMetrics);

    // Get predicted price
    const predictedPrice = govtMSPRates[grade];

    // Calculate price per kg
    const pricePerKg = (predictedPrice / 100).toFixed(2);

    // Log prediction (privacy-preserving)
    await MspLog.create({
      userId: req.user.id,
      cropType: 'Rice',
      predictedGrade: grade,
      qualityMetrics: {
        brokenPercentage: qualityMetrics.brokenPercentage.toFixed(2),
        discoloration: qualityMetrics.discoloration.toFixed(2),
        grainLength: qualityMetrics.grainLength.toFixed(2)
      },
      predictedPrice,
      govtMSP: govtMSPRates['Common'],
      location: {
        district: req.user.location.district,
        pincode: req.user.location.pincode
      }
    });

    // Return prediction (image is discarded from memory)
    res.status(200).json({
      success: true,
      data: {
        grade,
        pricePerQuintal: predictedPrice,
        pricePerKg: parseFloat(pricePerKg),
        qualityAnalysis: {
          brokenRicePercentage: parseFloat(qualityMetrics.brokenPercentage.toFixed(2)),
          discolorationPercentage: parseFloat(qualityMetrics.discoloration.toFixed(2)),
          averageGrainLength: parseFloat(qualityMetrics.grainLength.toFixed(2))
        },
        govtMSPReference: govtMSPRates['Common'],
        recommendation: grade === 'Grade A' 
          ? 'Excellent quality! You can get premium prices.'
          : grade === 'Common'
          ? 'Good quality. Fair market value expected.'
          : 'Consider improving harvesting/storage methods for better prices.'
      }
    });

  } catch (error) {
    console.error('MSP Prediction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing image',
      error: error.message
    });
  }
};

// @desc    Get MSP prediction history
// @route   GET /api/msp/history
// @access  Private
exports.getHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const logs = await MspLog.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-userId');

    const total = await MspLog.countDocuments({ userId: req.user.id });

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching history',
      error: error.message
    });
  }
};

// @desc    Get MSP statistics (Admin only)
// @route   GET /api/msp/stats
// @access  Private (Admin)
exports.getStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const matchStage = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) matchStage.createdAt.$gte = new Date(startDate);
      if (endDate) matchStage.createdAt.$lte = new Date(endDate);
    }

    const stats = await MspLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$predictedGrade',
          count: { $sum: 1 },
          avgPrice: { $avg: '$predictedPrice' }
        }
      }
    ]);

    const totalPredictions = await MspLog.countDocuments(matchStage);

    res.status(200).json({
      success: true,
      data: {
        totalPredictions,
        gradeDistribution: stats,
        avgPriceOverall: stats.reduce((sum, item) => sum + item.avgPrice, 0) / stats.length || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
};
