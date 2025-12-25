const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');
const Listing = require('./src/models/Listing');

const testListings = [
  {
    phone: '9876543001',
    cropType: 'Paddy Straw',
    quantity: 15,
    pricePerTon: 3500,
    description: 'High quality paddy straw, well dried, suitable for cattle feed and biomass energy production. Available immediately after harvest season.',
    qualityGrade: 'Premium',
    moistureLevel: 'Low (<10%)',
    collectionMethod: 'Mechanical',
    isOrganic: true
  },
  {
    phone: '9876543002',
    cropType: 'Husk',
    quantity: 12,
    pricePerTon: 3200,
    description: 'Premium rice husk, excellent for animal bedding and mushroom cultivation. Properly stored and ready for immediate delivery.',
    qualityGrade: 'Premium',
    moistureLevel: 'Medium (10-15%)',
    collectionMethod: 'Manual',
    isOrganic: false
  },
  {
    phone: '9876543003',
    cropType: 'Sugarcane Bagasse',
    quantity: 8,
    pricePerTon: 4000,
    description: 'High-quality sugarcane bagasse, perfect for biofuel production and composting. Well-processed and moisture-free.',
    qualityGrade: 'Standard',
    moistureLevel: 'Low (<10%)',
    collectionMethod: 'Mechanical',
    isOrganic: false
  },
  {
    phone: '9876543004',
    cropType: 'Cotton Stalks',
    quantity: 10,
    pricePerTon: 2800,
    description: 'Good quality cotton stalks, suitable for biomass energy and paper production. Well-dried and properly processed.',
    qualityGrade: 'Standard',
    moistureLevel: 'Medium (10-15%)',
    collectionMethod: 'Manual',
    isOrganic: true
  },
  {
    phone: '9876543005',
    cropType: 'Other',
    quantity: 6,
    pricePerTon: 3000,
    description: 'Mixed agricultural waste including various crop residues. Ideal for composting and organic farming applications.',
    qualityGrade: 'Basic',
    moistureLevel: 'High (>15%)',
    collectionMethod: 'Manual',
    isOrganic: true
  }
];

async function createTestListings() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    for (const listingData of testListings) {
      const user = await User.findOne({ phone: listingData.phone });
      if (!user) {
        console.log(`User not found for phone: ${listingData.phone}`);
        continue;
      }
      
      const listing = {
        farmerId: user._id,
        cropType: listingData.cropType,
        quantity: listingData.quantity,
        pricePerTon: listingData.pricePerTon,
        description: listingData.description,
        location: user.location,
        contactNumber: user.phone,
        qualityGrade: listingData.qualityGrade,
        moistureLevel: listingData.moistureLevel,
        collectionMethod: listingData.collectionMethod,
        isOrganic: listingData.isOrganic
      };
      
      await Listing.create(listing);
      console.log(`Created listing for ${listingData.cropType} by ${listingData.phone}`);
    }
    
    console.log('All test listings created successfully!');
  } catch (error) {
    console.error('Error creating listings:', error);
  } finally {
    await mongoose.connection.close();
  }
}

createTestListings();
