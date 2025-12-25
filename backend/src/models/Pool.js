const mongoose = require('mongoose');

const poolSchema = new mongoose.Schema({
  creatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: [true, 'Transport date is required'],
    validate: {
      validator: function(value) {
        return value >= new Date();
      },
      message: 'Date must be in the future'
    }
  },
  route: {
    from: {
      type: String,
      required: [true, 'Starting location is required']
    },
    to: {
      type: String,
      required: [true, 'Destination is required']
    },
    fromPincode: {
      type: String,
      required: true,
      match: [/^\d{6}$/, 'Invalid pincode']
    },
    toPincode: {
      type: String,
      match: [/^\d{6}$/, 'Invalid pincode']
    },
    // Optimized route coordinates
    optimizedRoute: {
      waypoints: [{
        lat: Number,
        lng: Number,
        address: String,
        farmerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        }
      }],
      distance: Number, // in km
      duration: Number, // in minutes
      geometry: mongoose.Schema.Types.Mixed // GeoJSON geometry
    },
    // Original coordinates
    fromCoordinates: {
      lat: Number,
      lng: Number
    },
    toCoordinates: {
      lat: Number,
      lng: Number
    }
  },
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: [2, 'Capacity must be at least 2'],
    max: [6, 'Capacity cannot exceed 6']
  },
  // Space capacity in tons
  totalSpace: {
    type: Number,
    required: [true, 'Total space capacity is required'],
    min: [0.1, 'Total space must be at least 0.1 tons']
  },
  // Creator's space requirement
  creatorSpaceRequired: {
    type: Number,
    required: [true, 'Creator space requirement is required'],
    min: [0.1, 'Space requirement must be at least 0.1 tons']
  },
  joinedFarmers: [{
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    pickupLocation: {
      lat: Number,
      lng: Number,
      address: String
    },
    // Space required by this farmer (in tons)
    spaceRequired: {
      type: Number,
      required: [true, 'Space requirement is required'],
      min: [0.1, 'Space requirement must be at least 0.1 tons']
    },
    // Optional: Different origin/destination for this farmer
    fromPincode: {
      type: String,
      match: [/^\d{6}$/, 'Invalid pincode']
    },
    toPincode: {
      type: String,
      match: [/^\d{6}$/, 'Invalid pincode']
    },
    fromCoordinates: {
      lat: Number,
      lng: Number
    },
    toCoordinates: {
      lat: Number,
      lng: Number
    },
    costShare: Number // Shapley value for this farmer
  }],
  estimatedCost: {
    type: Number,
    required: true
  },
  optimizedCost: {
    type: Number // Cost after optimization
  },
  costPerFarmer: {
    type: Number
  },
  costBreakdown: {
    type: mongoose.Schema.Types.Mixed, // Object with farmerId as keys, cost as values
    default: {}
  },
  // Cost breakdown using Shapley values (object with farmerId as keys)
  // Note: costBreakdown is already defined above, removing duplicate
  // Weather information
  weather: {
    condition: String,
    description: String,
    isRainy: Boolean,
    isSuitable: Boolean,
    temperature: {
      max: Number,
      min: Number
    },
    precipitation: Number,
    checkedAt: Date
  },
  // Clustering information
  clusterId: String,
  // Optimization metadata
  optimization: {
    algorithm: String, // 'VRP', 'TSP', etc.
    optimizedAt: Date,
    savings: Number, // Cost savings from optimization
    routeSimilarity: Number // Similarity score with other routes
  },
  status: {
    type: String,
    enum: ['Open', 'Full', 'Completed', 'Cancelled', 'Optimizing'],
    default: 'Open'
  },
  notes: {
    type: String,
    maxlength: 300
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Calculate cost per farmer and check space availability before saving
poolSchema.pre('save', function(next) {
  const totalParticipants = this.joinedFarmers.length + 1; // +1 for creator
  
  // Calculate total space used
  const creatorSpace = this.creatorSpaceRequired || 0;
  const joinedSpace = this.joinedFarmers.reduce((sum, farmer) => sum + (farmer.spaceRequired || 0), 0);
  const totalSpaceUsed = creatorSpace + joinedSpace;
  
  // Use optimized cost if available, otherwise use estimated
  const totalCost = this.optimizedCost || this.estimatedCost;
  
  // If cost breakdown exists (Shapley values), use those
  if (this.costBreakdown && typeof this.costBreakdown === 'object' && Object.keys(this.costBreakdown).length > 0) {
    // Cost breakdown already set, don't override
    // Calculate average for costPerFarmer display
    const costs = Object.values(this.costBreakdown);
    this.costPerFarmer = costs.reduce((a, b) => a + b, 0) / costs.length;
  } else {
    // Simple equal split
    this.costPerFarmer = totalCost / totalParticipants;
  }
  
  // Update status based on capacity AND space
  const isFarmerLimitReached = totalParticipants >= this.capacity;
  const isSpaceLimitReached = totalSpaceUsed >= (this.totalSpace || 0);
  
  if (isFarmerLimitReached || isSpaceLimitReached) {
    this.status = 'Full';
  } else if (this.status === 'Full' && !isFarmerLimitReached && !isSpaceLimitReached) {
    this.status = 'Open';
  }
  
  next();
});

// Virtual for available space
poolSchema.virtual('availableSpace').get(function() {
  const creatorSpace = this.creatorSpaceRequired || 0;
  const joinedSpace = this.joinedFarmers.reduce((sum, farmer) => sum + (farmer.spaceRequired || 0), 0);
  const totalSpaceUsed = creatorSpace + joinedSpace;
  return Math.max(0, (this.totalSpace || 0) - totalSpaceUsed);
});

// Virtual for used space
poolSchema.virtual('usedSpace').get(function() {
  const creatorSpace = this.creatorSpaceRequired || 0;
  const joinedSpace = this.joinedFarmers.reduce((sum, farmer) => sum + (farmer.spaceRequired || 0), 0);
  return creatorSpace + joinedSpace;
});

// Index for efficient querying
poolSchema.index({ 'route.fromPincode': 1, status: 1, date: 1 });
poolSchema.index({ creatorId: 1 });

module.exports = mongoose.model('Pool', poolSchema);
