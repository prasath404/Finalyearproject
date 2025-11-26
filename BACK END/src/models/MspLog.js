const mongoose = require('mongoose');

const mspLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cropType: {
    type: String,
    default: 'Rice'
  },
  predictedGrade: {
    type: String,
    enum: ['Grade A', 'Common', 'Below Standard'],
    required: true
  },
  qualityMetrics: {
    brokenPercentage: {
      type: Number,
      min: 0,
      max: 100
    },
    discoloration: {
      type: Number,
      min: 0,
      max: 100
    },
    grainLength: {
      type: Number
    }
  },
  predictedPrice: {
    type: Number,
    required: true,
    min: 0
  },
  govtMSP: {
    type: Number,
    required: true
  },
  location: {
    district: String,
    pincode: String
  }
}, {
  timestamps: true
});

// Index for analytics queries
mspLogSchema.index({ createdAt: -1 });
mspLogSchema.index({ userId: 1 });
mspLogSchema.index({ predictedGrade: 1 });

module.exports = mongoose.model('MspLog', mspLogSchema);
