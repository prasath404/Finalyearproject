const Pool = require('../models/Pool');

// @desc    Create new tractor pool
// @route   POST /api/pooling/create
// @access  Private (Farmer only)
exports.createPool = async (req, res) => {
  try {
    const { date, route, capacity, estimatedCost, notes } = req.body;

    const pool = await Pool.create({
      creatorId: req.user.id,
      date,
      route: {
        from: route.from,
        to: route.to,
        fromPincode: route.fromPincode || req.user.location.pincode
      },
      capacity,
      estimatedCost,
      notes,
      joinedFarmers: [] // Creator joins automatically when needed
    });

    await pool.populate('creatorId', 'name phone location.village');

    res.status(201).json({
      success: true,
      message: 'Tractor pool created successfully',
      data: pool
    });
  } catch (error) {
    console.error('Create pool error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating pool',
      error: error.message
    });
  }
};

// @desc    Get nearby pools
// @route   GET /api/pooling/nearby
// @access  Private (Farmer)
exports.getNearbyPools = async (req, res) => {
  try {
    const { pincode, date, maxDistance } = req.query;
    const searchPincode = pincode || req.user.location.pincode;
    const distanceKm = maxDistance ? parseInt(maxDistance) : 50; // Default 50km radius

    // Base query - show all open pools (not just exact pincode match)
    const query = {
      status: { $in: ['Open', 'Optimizing'] }
    };

    // If pincode provided, optionally filter by nearby pincodes
    // For now, show all open pools to make testing easier
    // In production, you could add geospatial query here

    if (date) {
      const searchDate = new Date(date);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      query.date = {
        $gte: searchDate,
        $lt: nextDay
      };
    } else {
      // Only future pools
      query.date = { $gte: new Date() };
    }

    const pools = await Pool.find(query)
      .populate('creatorId', 'name phone location.village location.pincode')
      .populate('joinedFarmers.farmerId', 'name location.village location.pincode')
      .sort({ date: 1 });

    // Filter out pools created by the current user (they see it in "My Pools")
    const filteredPools = pools.filter(pool => 
      pool.creatorId._id.toString() !== req.user.id.toString()
    );

    res.status(200).json({
      success: true,
      count: filteredPools.length,
      data: filteredPools
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching pools',
      error: error.message
    });
  }
};

// @desc    Join existing pool
// @route   POST /api/pooling/join/:id
// @access  Private (Farmer)
exports.joinPool = async (req, res) => {
  try {
    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    // Check if pool is open
    if (pool.status !== 'Open') {
      return res.status(400).json({
        success: false,
        message: 'This pool is not accepting new members'
      });
    }

    // Check if already joined or is creator
    const alreadyJoined = pool.joinedFarmers.some(
      farmer => farmer.farmerId.toString() === req.user.id
    );
    const isCreator = pool.creatorId.toString() === req.user.id;

    if (alreadyJoined || isCreator) {
      return res.status(400).json({
        success: false,
        message: 'You are already part of this pool'
      });
    }

    // Check capacity
    const currentCount = pool.joinedFarmers.length + 1; // +1 for creator
    if (currentCount >= pool.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Pool is already full'
      });
    }

    // Add farmer to pool
    pool.joinedFarmers.push({
      farmerId: req.user.id,
      joinedAt: new Date()
    });

    await pool.save();
    await pool.populate('creatorId joinedFarmers.farmerId', 'name phone location.village');

    res.status(200).json({
      success: true,
      message: 'Successfully joined the pool',
      data: pool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error joining pool',
      error: error.message
    });
  }
};

// @desc    Leave pool
// @route   DELETE /api/pooling/leave/:id
// @access  Private (Farmer)
exports.leavePool = async (req, res) => {
  try {
    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    // Check if user is in the pool
    const farmerIndex = pool.joinedFarmers.findIndex(
      farmer => farmer.farmerId.toString() === req.user.id
    );

    if (farmerIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not part of this pool'
      });
    }

    // Remove farmer
    pool.joinedFarmers.splice(farmerIndex, 1);

    // Update status back to Open if it was Full
    if (pool.status === 'Full') {
      pool.status = 'Open';
    }

    await pool.save();

    res.status(200).json({
      success: true,
      message: 'Successfully left the pool'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error leaving pool',
      error: error.message
    });
  }
};

// @desc    Get my pools (created and joined)
// @route   GET /api/pooling/my-pools
// @access  Private (Farmer)
exports.getMyPools = async (req, res) => {
  try {
    // Pools created by user
    const createdPools = await Pool.find({ creatorId: req.user.id })
      .populate('joinedFarmers.farmerId', 'name phone location.village')
      .sort({ date: -1 });

    // Pools joined by user
    const joinedPools = await Pool.find({
      'joinedFarmers.farmerId': req.user.id
    })
      .populate('creatorId', 'name phone location.village')
      .populate('joinedFarmers.farmerId', 'name phone location.village')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: {
        created: createdPools,
        joined: joinedPools
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching your pools',
      error: error.message
    });
  }
};

// @desc    Update pool status
// @route   PUT /api/pooling/status/:id
// @access  Private (Creator only)
exports.updatePoolStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    // Check if user is creator
    if (pool.creatorId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only pool creator can update status'
      });
    }

    pool.status = status;
    await pool.save();

    res.status(200).json({
      success: true,
      message: 'Pool status updated',
      data: pool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating pool status',
      error: error.message
    });
  }
};
