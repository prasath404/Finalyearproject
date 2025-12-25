const { calculateDistance } = require('./geocodingService');

/**
 * DBSCAN clustering algorithm for grouping farmers by location
 * Groups farmers going in similar directions
 */
const dbscan = (points, eps = 10, minPts = 2) => {
  const clusters = [];
  const visited = new Set();
  const noise = new Set();
  
  const getNeighbors = (pointIndex) => {
    const neighbors = [];
    for (let i = 0; i < points.length; i++) {
      if (i === pointIndex) continue;
      const dist = calculateDistance(
        points[pointIndex].lat,
        points[pointIndex].lng,
        points[i].lat,
        points[i].lng
      );
      if (dist <= eps) {
        neighbors.push(i);
      }
    }
    return neighbors;
  };
  
  const expandCluster = (pointIndex, neighbors, clusterId) => {
    clusters[clusterId] = clusters[clusterId] || [];
    clusters[clusterId].push(points[pointIndex]);
    visited.add(pointIndex);
    
    for (let i = 0; i < neighbors.length; i++) {
      const neighborIndex = neighbors[i];
      if (!visited.has(neighborIndex)) {
        visited.add(neighborIndex);
        const neighborNeighbors = getNeighbors(neighborIndex);
        if (neighborNeighbors.length >= minPts) {
          neighbors.push(...neighborNeighbors);
        }
      }
      if (!clusters.some(cluster => cluster.includes(points[neighborIndex]))) {
        clusters[clusterId].push(points[neighborIndex]);
      }
    }
  };
  
  let clusterId = 0;
  for (let i = 0; i < points.length; i++) {
    if (visited.has(i)) continue;
    
    visited.add(i);
    const neighbors = getNeighbors(i);
    
    if (neighbors.length < minPts) {
      noise.add(i);
    } else {
      expandCluster(i, neighbors, clusterId);
      clusterId++;
    }
  }
  
  return {
    clusters: clusters.filter(c => c.length >= minPts),
    noise: Array.from(noise).map(i => points[i])
  };
};

/**
 * K-Means clustering (alternative to DBSCAN)
 */
const kmeans = (points, k = 3, maxIterations = 100) => {
  if (points.length <= k) {
    return points.map((p, i) => ({ cluster: i, point: p }));
  }
  
  // Initialize centroids randomly
  let centroids = [];
  for (let i = 0; i < k; i++) {
    const randomIndex = Math.floor(Math.random() * points.length);
    centroids.push({
      lat: points[randomIndex].lat,
      lng: points[randomIndex].lng
    });
  }
  
  let assignments = [];
  
  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign points to nearest centroid
    assignments = points.map(point => {
      let minDist = Infinity;
      let nearestCluster = 0;
      
      centroids.forEach((centroid, idx) => {
        const dist = calculateDistance(
          point.lat,
          point.lng,
          centroid.lat,
          centroid.lng
        );
        if (dist < minDist) {
          minDist = dist;
          nearestCluster = idx;
        }
      });
      
      return { cluster: nearestCluster, point };
    });
    
    // Update centroids
    const newCentroids = [];
    for (let i = 0; i < k; i++) {
      const clusterPoints = assignments
        .filter(a => a.cluster === i)
        .map(a => a.point);
      
      if (clusterPoints.length > 0) {
        const avgLat = clusterPoints.reduce((sum, p) => sum + p.lat, 0) / clusterPoints.length;
        const avgLng = clusterPoints.reduce((sum, p) => sum + p.lng, 0) / clusterPoints.length;
        newCentroids.push({ lat: avgLat, lng: avgLng });
      } else {
        newCentroids.push(centroids[i]);
      }
    }
    
    // Check convergence
    let converged = true;
    for (let i = 0; i < k; i++) {
      const dist = calculateDistance(
        centroids[i].lat,
        centroids[i].lng,
        newCentroids[i].lat,
        newCentroids[i].lng
      );
      if (dist > 0.1) {
        converged = false;
        break;
      }
    }
    
    if (converged) break;
    centroids = newCentroids;
  }
  
  // Group by cluster
  const clusters = [];
  for (let i = 0; i < k; i++) {
    clusters.push(
      assignments
        .filter(a => a.cluster === i)
        .map(a => a.point)
    );
  }
  
  return clusters.filter(c => c.length > 0);
};

/**
 * Group farmers by direction (destination similarity)
 */
const groupByDirection = (farmers, destinationThreshold = 20) => {
  const groups = [];
  const processed = new Set();
  
  farmers.forEach((farmer, idx) => {
    if (processed.has(idx)) return;
    
    const group = [farmer];
    processed.add(idx);
    
    farmers.forEach((otherFarmer, otherIdx) => {
      if (processed.has(otherIdx) || idx === otherIdx) return;
      
      const dist = calculateDistance(
        farmer.destination.lat,
        farmer.destination.lng,
        otherFarmer.destination.lat,
        otherFarmer.destination.lng
      );
      
      if (dist <= destinationThreshold) {
        group.push(otherFarmer);
        processed.add(otherIdx);
      }
    });
    
    groups.push(group);
  });
  
  return groups;
};

module.exports = {
  dbscan,
  kmeans,
  groupByDirection
};

