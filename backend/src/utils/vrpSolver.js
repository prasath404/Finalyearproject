/**
 * Vehicle Routing Problem (VRP) Solver
 * Optimizes routes for multiple farmers sharing transport
 * Uses nearest neighbor heuristic with improvements
 */

/**
 * Solve VRP using nearest neighbor with 2-opt improvement
 */
const solveVRP = (depot, customers, vehicleCapacity = 6) => {
  if (!customers || customers.length === 0) {
    return {
      routes: [],
      totalDistance: 0,
      totalCost: 0
    };
  }
  
  // If customers fit in one vehicle, solve as TSP
  if (customers.length <= vehicleCapacity) {
    const route = solveTSP([depot, ...customers, depot]);
    return {
      routes: [route],
      totalDistance: calculateRouteDistance(route),
      totalCost: calculateRouteDistance(route) * 10 // Base cost per km
    };
  }
  
  // Multiple vehicles needed - use cluster-first route-second
  const clusters = clusterCustomers(customers, vehicleCapacity);
  const routes = [];
  let totalDistance = 0;
  
  clusters.forEach(cluster => {
    const route = solveTSP([depot, ...cluster, depot]);
    routes.push(route);
    totalDistance += calculateRouteDistance(route);
  });
  
  return {
    routes,
    totalDistance,
    totalCost: totalDistance * 10
  };
};

/**
 * Solve Traveling Salesman Problem (TSP) using nearest neighbor + 2-opt
 */
const solveTSP = (points) => {
  if (points.length <= 2) return points;
  
  // Start with nearest neighbor
  let route = nearestNeighbor(points);
  
  // Improve with 2-opt
  route = twoOpt(route);
  
  return route;
};

/**
 * Nearest neighbor heuristic
 */
const nearestNeighbor = (points) => {
  if (points.length <= 2) return points;
  
  const route = [points[0]]; // Start from depot
  const remaining = points.slice(1);
  
  let current = points[0];
  
  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = distance(current, remaining[0]);
    
    for (let i = 1; i < remaining.length; i++) {
      const dist = distance(current, remaining[i]);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = i;
      }
    }
    
    current = remaining[nearestIdx];
    route.push(current);
    remaining.splice(nearestIdx, 1);
  }
  
  // Return to depot if not already there
  if (route[route.length - 1] !== points[0]) {
    route.push(points[0]);
  }
  
  return route;
};

/**
 * 2-opt improvement
 */
const twoOpt = (route) => {
  if (route.length <= 3) return route;
  
  let improved = true;
  let bestRoute = [...route];
  let bestDistance = calculateRouteDistance(route);
  
  while (improved) {
    improved = false;
    
    for (let i = 1; i < route.length - 2; i++) {
      for (let j = i + 1; j < route.length - 1; j++) {
        // Try swapping edges
        const newRoute = [...bestRoute];
        const segment = newRoute.slice(i, j + 1).reverse();
        newRoute.splice(i, j - i + 1, ...segment);
        
        const newDistance = calculateRouteDistance(newRoute);
        if (newDistance < bestDistance) {
          bestRoute = newRoute;
          bestDistance = newDistance;
          improved = true;
        }
      }
    }
  }
  
  return bestRoute;
};

/**
 * Cluster customers for multi-vehicle VRP
 */
const clusterCustomers = (customers, capacity) => {
  if (customers.length <= capacity) {
    return [customers];
  }
  
  const clusters = [];
  const remaining = [...customers];
  
  while (remaining.length > 0) {
    const cluster = [];
    let current = remaining[0];
    cluster.push(current);
    remaining.splice(0, 1);
    
    while (cluster.length < capacity && remaining.length > 0) {
      let nearestIdx = 0;
      let nearestDist = distance(current, remaining[0]);
      
      for (let i = 1; i < remaining.length; i++) {
        const dist = distance(current, remaining[i]);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }
      
      current = remaining[nearestIdx];
      cluster.push(current);
      remaining.splice(nearestIdx, 1);
    }
    
    clusters.push(cluster);
  }
  
  return clusters;
};

/**
 * Calculate distance between two points
 */
const distance = (p1, p2) => {
  const R = 6371; // Earth radius in km
  const dLat = (p2.lat - p1.lat) * Math.PI / 180;
  const dLng = (p2.lng - p1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Calculate total distance of a route
 */
const calculateRouteDistance = (route) => {
  if (route.length < 2) return 0;
  
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    total += distance(route[i], route[i + 1]);
  }
  return total;
};

/**
 * Dynamic VRP - Update route when new customer joins
 */
const updateVRP = (existingRoute, newCustomer, vehicleCapacity = 6) => {
  if (!existingRoute || existingRoute.length === 0) {
    return {
      route: [newCustomer],
      distance: 0
    };
  }
  
  // Find best insertion point
  let bestRoute = null;
  let bestDistance = Infinity;
  
  // Try inserting at each position
  for (let i = 1; i < existingRoute.length; i++) {
    const newRoute = [
      ...existingRoute.slice(0, i),
      newCustomer,
      ...existingRoute.slice(i)
    ];
    
    const dist = calculateRouteDistance(newRoute);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestRoute = newRoute;
    }
  }
  
  // Improve with 2-opt
  if (bestRoute) {
    bestRoute = twoOpt(bestRoute);
    bestDistance = calculateRouteDistance(bestRoute);
  }
  
  return {
    route: bestRoute || [...existingRoute, newCustomer],
    distance: bestDistance
  };
};

module.exports = {
  solveVRP,
  solveTSP,
  updateVRP,
  calculateRouteDistance
};

