const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cropType: {
    type: String,
    required: [true, 'Crop type is required'],
    enum: ['Paddy Straw', 'Husk', 'Sugarcane Bagasse', 'Cotton Stalks', 'Other']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0.1, 'Quantity must be at least 0.1 tons']
  },
  pricePerTon: {
    type: Number,
    required: [true, 'Price per ton is required'],
    min: [0, 'Price must be positive']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  location: {
    district: String,
    village: String,
    pincode: String
  },
  status: {
    type: String,
    enum: ['Available', 'Sold', 'Reserved'],
    default: 'Available'
  },
  images: [{
    type: String
  }],
  contactNumber: {
    type: String
  },
  viewCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for efficient querying
listingSchema.index({ 'location.district': 1, status: 1 });
listingSchema.index({ farmerId: 1 });
listingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Listing', listingSchema);
