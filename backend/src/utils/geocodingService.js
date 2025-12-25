const NodeGeocoder = require('node-geocoder');
const axios = require('axios');

// Initialize geocoder with free OpenStreetMap provider
const geocoder = NodeGeocoder({
  provider: 'openstreetmap',
  httpAdapter: 'https',
  formatter: null
});

/**
 * Convert pincode to coordinates (lat, lng)
 * Uses OpenStreetMap Nominatim API (free, no key required)
 */
const pincodeToCoordinates = async (pincode) => {
  try {
    // For Indian pincodes, search with country code
    const query = `${pincode}, India`;
    const results = await geocoder.geocode(query);
    
    if (results && results.length > 0) {
      return {
        lat: results[0].latitude,
        lng: results[0].longitude,
        formatted: results[0].formattedAddress
      };
    }
    
    // Fallback: Use Nominatim API directly
    const response = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: {
        q: query,
        format: 'json',
        limit: 1
      },
      headers: {
        'User-Agent': 'AgriConnect-App'
      }
    });
    
    if (response.data && response.data.length > 0) {
      return {
        lat: parseFloat(response.data[0].lat),
        lng: parseFloat(response.data[0].lon),
        formatted: response.data[0].display_name
      };
    }
    
    throw new Error('Location not found for pincode');
  } catch (error) {
    console.error('Geocoding error:', error);
    // Return approximate coordinates for Tamil Nadu (fallback)
    return {
      lat: 11.1271,
      lng: 78.6569,
      formatted: `Pincode ${pincode}, Tamil Nadu, India`
    };
  }
};

/**
 * Get coordinates for multiple pincodes
 */
const batchGeocode = async (pincodes) => {
  const results = await Promise.all(
    pincodes.map(async (pincode) => {
      const coords = await pincodeToCoordinates(pincode);
      return { pincode, ...coords };
    })
  );
  return results;
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 * Returns distance in kilometers
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

module.exports = {
  pincodeToCoordinates,
  batchGeocode,
  calculateDistance
};

