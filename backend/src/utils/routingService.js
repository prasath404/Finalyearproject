const axios = require('axios');
const { calculateDistance } = require('./geocodingService');

/**
 * Get route between two points using OSRM (Open Source Routing Machine)
 * Free, no API key required
 */
const getRoute = async (fromLat, fromLng, toLat, toLng) => {
  try {
    // Use OSRM demo server (free, public)
    const response = await axios.get('http://router.project-osrm.org/route/v1/driving/' + 
      `${fromLng},${fromLat};${toLng},${toLat}`, {
      params: {
        overview: 'full',
        geometries: 'geojson',
        steps: true
      }
    });
    
    if (response.data && response.data.routes && response.data.routes.length > 0) {
      const route = response.data.routes[0];
      return {
        distance: route.distance / 1000, // Convert to km
        duration: route.duration / 60, // Convert to minutes
        geometry: route.geometry,
        steps: route.legs[0].steps || []
      };
    }
    
    // Fallback: Use straight-line distance
    const distance = calculateDistance(fromLat, fromLng, toLat, toLng);
    return {
      distance,
      duration: distance * 2, // Rough estimate: 30 km/h average
      geometry: null,
      steps: []
    };
  } catch (error) {
    console.error('Routing error:', error);
    // Fallback: Use straight-line distance
    const distance = calculateDistance(fromLat, fromLng, toLat, toLng);
    return {
      distance,
      duration: distance * 2,
      geometry: null,
      steps: []
    };
  }
};

/**
 * Get optimized route for multiple waypoints (simplified TSP)
 */
const getOptimizedRoute = async (waypoints) => {
  try {
    // For multiple waypoints, use OSRM trip service (solves TSP)
    const coordinates = waypoints.map(wp => `${wp.lng},${wp.lat}`).join(';');
    
    const response = await axios.get('http://router.project-osrm.org/trip/v1/driving/' + coordinates, {
      params: {
        source: 'first',
        destination: 'last',
        roundtrip: false,
        geometries: 'geojson'
      }
    });
    
    if (response.data && response.data.trips && response.data.trips.length > 0) {
      const trip = response.data.trips[0];
      return {
        distance: trip.distance / 1000,
        duration: trip.duration / 60,
        geometry: trip.geometry,
        waypointOrder: trip.waypoints.map(w => w.waypoint_index)
      };
    }
    
    // Fallback: Return waypoints in order
    return {
      distance: 0,
      duration: 0,
      geometry: null,
      waypointOrder: waypoints.map((_, i) => i)
    };
  } catch (error) {
    console.error('Optimized routing error:', error);
    // Fallback: Return waypoints in order
    return {
      distance: 0,
      duration: 0,
      geometry: null,
      waypointOrder: waypoints.map((_, i) => i)
    };
  }
};

/**
 * Calculate route cost based on distance and other factors
 */
const calculateRouteCost = (distance, baseCostPerKm = 10, factors = {}) => {
  let cost = distance * baseCostPerKm;
  
  // Apply factors
  if (factors.weatherRisk) {
    cost *= 1.2; // 20% increase for bad weather
  }
  if (factors.nightTravel) {
    cost *= 1.15; // 15% increase for night travel
  }
  if (factors.roadCondition === 'poor') {
    cost *= 1.3; // 30% increase for poor roads
  }
  
  return Math.round(cost);
};

module.exports = {
  getRoute,
  getOptimizedRoute,
  calculateRouteCost
};

