const Listing = require('../models/Listing');
const User = require('../models/User');
const path = require('path');

// @desc    Create new listing
// @route   POST /api/marketplace/create
// @access  Private (Farmer only)
exports.createListing = async (req, res) => {
  try {
    const { cropType, quantity, pricePerTon, description, qualityGrade, moistureLevel, collectionMethod } = req.body;

    // Handle uploaded images
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/uploads/marketplace/${file.filename}`);
    }

    const listing = await Listing.create({
      farmerId: req.user.id,
      cropType,
      quantity,
      pricePerTon,
      description,
      location: {
        district: req.user.location.district,
        village: req.user.location.village,
        pincode: req.user.location.pincode
      },
      contactNumber: req.user.phone,
      images,
      // Enhanced stubble-specific fields
      qualityGrade: qualityGrade || 'Standard',
      moistureLevel: moistureLevel || 'Unknown',
      collectionMethod: collectionMethod || 'Manual'
    });

    res.status(201).json({
      success: true,
      message: 'Listing created successfully',
      data: listing
    });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating listing',
      error: error.message
    });
  }
};

// @desc    Get all listings (marketplace feed)
// @route   GET /api/marketplace/feed
// @access  Public
exports.getListings = async (req, res) => {
  try {
    const { district, cropType, status, page = 1, limit = 20 } = req.query;

    // Build query
    const query = {};
    if (district) query['location.district'] = district;
    if (cropType) query.cropType = cropType;
    if (status) query.status = status;
    else query.status = 'Available'; // Default to available only

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const listings = await Listing.find(query)
      .populate('farmerId', 'name location.village')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Listing.countDocuments(query);

    res.status(200).json({
      success: true,
      count: listings.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: listings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching listings',
      error: error.message
    });
  }
};

// @desc    Get single listing
// @route   GET /api/marketplace/:id
// @access  Public
exports.getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('farmerId', 'name phone location');

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Increment view count
    listing.viewCount += 1;
    await listing.save();

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching listing',
      error: error.message
    });
  }
};

// @desc    Get farmer's own listings
// @route   GET /api/marketplace/my-listings
// @access  Private (Farmer)
exports.getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ farmerId: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: listings.length,
      data: listings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching your listings',
      error: error.message
    });
  }
};

// @desc    Update listing status
// @route   PUT /api/marketplace/status/:id
// @access  Private (Farmer - owner only)
exports.updateListingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    let listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Check ownership
    if (listing.farmerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this listing'
      });
    }

    listing.status = status;
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Listing status updated',
      data: listing
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating listing',
      error: error.message
    });
  }
};

// @desc    Delete listing
// @route   DELETE /api/marketplace/:id
// @access  Private (Farmer - owner only)
exports.deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Check ownership
    if (listing.farmerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this listing'
      });
    }

    await listing.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Listing deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting listing',
      error: error.message
    });
  }
};

// @desc    Purchase a listing
// @route   POST /api/marketplace/purchase/:id
// @access  Private (Buyer)
exports.purchaseListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    if (listing.status !== 'Available') {
      return res.status(400).json({
        success: false,
        message: 'Listing is no longer available'
      });
    }

    // Update listing status to Reserved
    listing.status = 'Reserved';
    listing.reservedBy = req.user.id;
    listing.reservedAt = new Date();
    
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Purchase request sent successfully!',
      data: listing
    });
  } catch (error) {
    console.error('Purchase listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing purchase',
      error: error.message
    });
  }
};

// @desc    Get marketplace statistics
// @route   GET /api/marketplace/stats
// @access  Private (Admin)
exports.getMarketplaceStats = async (req, res) => {
  try {
    const totalListings = await Listing.countDocuments();
    const availableListings = await Listing.countDocuments({ status: 'Available' });
    const soldListings = await Listing.countDocuments({ status: 'Sold' });

    const wasteStats = await Listing.aggregate([
      { $match: { status: 'Sold' } },
      {
        $group: {
          _id: '$cropType',
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalListings,
        availableListings,
        soldListings,
        wasteStats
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
