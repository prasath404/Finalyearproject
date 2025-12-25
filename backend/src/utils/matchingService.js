/**
 * Bipartite matching using Hungarian algorithm (simplified implementation)
 * Matches farmers to available trucks/vehicles
 */
const matchFarmersToTrucks = (farmers, trucks) => {
  if (!farmers || farmers.length === 0 || !trucks || trucks.length === 0) {
    return [];
  }
  
  // Use greedy matching (simpler and works well for this use case)
  return greedyMatching(farmers, trucks);
};

/**
 * Greedy matching (fallback)
 */
const greedyMatching = (farmers, trucks) => {
  const matches = [];
  const usedTrucks = new Set();
  
  farmers.forEach(farmer => {
    let bestTruck = null;
    let bestCost = Infinity;
    
    trucks.forEach((truck, idx) => {
      if (usedTrucks.has(idx)) return;
      
      const distance = calculateDistance(
        farmer.location.lat,
        farmer.location.lng,
        truck.location.lat,
        truck.location.lng
      );
      
      const capacityOk = farmer.loadSize <= truck.capacity;
      const cost = distance * 10 + (capacityOk ? 0 : 1000);
      
      if (cost < bestCost) {
        bestCost = cost;
        bestTruck = { truck, idx };
      }
    });
    
    if (bestTruck) {
      matches.push({
        farmer,
        truck: bestTruck.truck,
        cost: bestCost
      });
      usedTrucks.add(bestTruck.idx);
    }
  });
  
  return matches;
};

/**
 * Calculate distance between two points
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Match farmers to pools based on route similarity
 */
const matchFarmersToPools = (farmers, pools, similarityThreshold = 70) => {
  const matches = [];
  
  farmers.forEach(farmer => {
    let bestPool = null;
    let bestSimilarity = 0;
    
    pools.forEach(pool => {
      if (pool.status !== 'Open' || pool.joinedFarmers.length >= pool.capacity) {
        return;
      }
      
      // Calculate route similarity
      const similarity = calculateRouteSimilarity(
        farmer.route,
        pool.route
      );
      
      if (similarity > bestSimilarity && similarity >= similarityThreshold) {
        bestSimilarity = similarity;
        bestPool = pool;
      }
    });
    
    if (bestPool) {
      matches.push({
        farmer,
        pool: bestPool,
        similarity: bestSimilarity
      });
    }
  });
  
  return matches;
};

/**
 * Calculate route similarity (simplified)
 */
const calculateRouteSimilarity = (route1, route2) => {
  if (!route1 || !route2) return 0;
  
  // Compare origin and destination
  const originDist = calculateDistance(
    route1.from.lat,
    route1.from.lng,
    route2.from.lat,
    route2.from.lng
  );
  
  const destDist = calculateDistance(
    route1.to.lat,
    route1.to.lng,
    route2.to.lat,
    route2.to.lng
  );
  
  // Similarity decreases with distance
  const maxDist = 50; // km
  const originSim = Math.max(0, 100 - (originDist / maxDist) * 100);
  const destSim = Math.max(0, 100 - (destDist / maxDist) * 100);
  
  return (originSim + destSim) / 2;
};

module.exports = {
  matchFarmersToTrucks,
  matchFarmersToPools,
  greedyMatching
};

