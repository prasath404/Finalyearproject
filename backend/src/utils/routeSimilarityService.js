const { calculateDistance } = require('./geocodingService');

/**
 * Dynamic Time Warping (DTW) for route similarity
 * Measures similarity between two routes even if they have different lengths
 */
const dtw = (route1, route2) => {
  if (!route1 || !route2 || route1.length === 0 || route2.length === 0) {
    return Infinity;
  }
  
  const n = route1.length;
  const m = route2.length;
  
  // Create cost matrix
  const costMatrix = [];
  for (let i = 0; i <= n; i++) {
    costMatrix[i] = new Array(m + 1).fill(Infinity);
  }
  costMatrix[0][0] = 0;
  
  // Fill cost matrix
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = calculateDistance(
        route1[i - 1].lat,
        route1[i - 1].lng,
        route2[j - 1].lat,
        route2[j - 1].lng
      );
      
      costMatrix[i][j] = cost + Math.min(
        costMatrix[i - 1][j],     // insertion
        costMatrix[i][j - 1],     // deletion
        costMatrix[i - 1][j - 1]  // match
      );
    }
  }
  
  return costMatrix[n][m];
};

/**
 * Calculate route overlap percentage
 */
const calculateRouteOverlap = (route1, route2, threshold = 5) => {
  if (!route1 || !route2 || route1.length === 0 || route2.length === 0) {
    return 0;
  }
  
  let overlapCount = 0;
  const totalPoints = Math.max(route1.length, route2.length);
  
  // Check each point in route1 against route2
  route1.forEach(point1 => {
    const hasNearbyPoint = route2.some(point2 => {
      const dist = calculateDistance(
        point1.lat,
        point1.lng,
        point2.lat,
        point2.lng
      );
      return dist <= threshold;
    });
    if (hasNearbyPoint) overlapCount++;
  });
  
  return (overlapCount / totalPoints) * 100;
};

/**
 * Graph matching for route similarity
 * Compares routes as graphs
 */
const graphMatching = (route1, route2) => {
  if (!route1 || !route2) return { similarity: 0, overlap: 0 };
  
  // Convert routes to graphs (nodes = waypoints, edges = segments)
  const graph1 = routeToGraph(route1);
  const graph2 = routeToGraph(route2);
  
  // Calculate similarity based on common segments
  const commonSegments = findCommonSegments(graph1, graph2);
  const totalSegments = Math.max(graph1.edges.length, graph2.edges.length);
  
  const similarity = totalSegments > 0 
    ? (commonSegments / totalSegments) * 100 
    : 0;
  
  return {
    similarity,
    overlap: similarity,
    commonSegments
  };
};

const routeToGraph = (route) => {
  const nodes = route.map((point, idx) => ({
    id: idx,
    lat: point.lat,
    lng: point.lng
  }));
  
  const edges = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      from: nodes[i].id,
      to: nodes[i + 1].id,
      distance: calculateDistance(
        nodes[i].lat,
        nodes[i].lng,
        nodes[i + 1].lat,
        nodes[i + 1].lng
      )
    });
  }
  
  return { nodes, edges };
};

const findCommonSegments = (graph1, graph2, threshold = 5) => {
  let commonCount = 0;
  
  graph1.edges.forEach(edge1 => {
    const node1From = graph1.nodes[edge1.from];
    const node1To = graph1.nodes[edge1.to];
    
    const hasMatch = graph2.edges.some(edge2 => {
      const node2From = graph2.nodes[edge2.from];
      const node2To = graph2.nodes[edge2.to];
      
      const distFrom = calculateDistance(
        node1From.lat,
        node1From.lng,
        node2From.lat,
        node2From.lng
      );
      const distTo = calculateDistance(
        node1To.lat,
        node1To.lng,
        node2To.lat,
        node2To.lng
      );
      
      return distFrom <= threshold && distTo <= threshold;
    });
    
    if (hasMatch) commonCount++;
  });
  
  return commonCount;
};

/**
 * Find overlapping routes
 */
const findOverlappingRoutes = (routes, similarityThreshold = 50) => {
  const overlaps = [];
  
  for (let i = 0; i < routes.length; i++) {
    for (let j = i + 1; j < routes.length; j++) {
      const overlap = calculateRouteOverlap(routes[i].waypoints, routes[j].waypoints);
      if (overlap >= similarityThreshold) {
        overlaps.push({
          route1: i,
          route2: j,
          overlap: overlap,
          similarity: overlap
        });
      }
    }
  }
  
  return overlaps;
};

module.exports = {
  dtw,
  calculateRouteOverlap,
  graphMatching,
  findOverlappingRoutes
};

