const Pool = require('../models/Pool');
const User = require('../models/User');
const { pincodeToCoordinates, batchGeocode, calculateDistance } = require('../utils/geocodingService');
const { getWeatherForecast, isWeatherSuitable } = require('../utils/weatherService');
const { getRoute, getOptimizedRoute, calculateRouteCost } = require('../utils/routingService');
const { dbscan, kmeans, groupByDirection } = require('../utils/clusteringService');
const { dtw, calculateRouteOverlap, findOverlappingRoutes } = require('../utils/routeSimilarityService');
const { solveVRP, updateVRP } = require('../utils/vrpSolver');
const { matchFarmersToPools } = require('../utils/matchingService');
const { calculatePoolingShapleyValue } = require('../utils/shapleyValue');

/**
 * Create pool with automatic optimization
 */
exports.createOptimizedPool = async (req, res) => {
  try {
    const { date, route, capacity, estimatedCost, notes, totalSpace, creatorSpaceRequired } = req.body;

    // Validate space requirements
    if (!totalSpace || totalSpace <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Total space capacity is required and must be greater than 0'
      });
    }

    if (!creatorSpaceRequired || creatorSpaceRequired <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Creator space requirement is required and must be greater than 0'
      });
    }

    if (creatorSpaceRequired > totalSpace) {
      return res.status(400).json({
        success: false,
        message: 'Creator space requirement cannot exceed total space capacity'
      });
    }

    // Get coordinates for route
    const fromCoords = await pincodeToCoordinates(route.fromPincode);
    const toCoords = route.toPincode 
      ? await pincodeToCoordinates(route.toPincode)
      : await pincodeToCoordinates(route.fromPincode); // Fallback

    // Check weather
    const weather = await getWeatherForecast(route.fromPincode, date);
    
    // Get initial route
    const routeData = await getRoute(
      fromCoords.lat,
      fromCoords.lng,
      toCoords.lat,
      toCoords.lng
    );

    // Calculate optimized cost, but respect user's estimated cost if it's reasonable
    const calculatedOptimizedCost = calculateRouteCost(routeData.distance, 10, {
      weatherRisk: !isWeatherSuitable(weather)
    });
    
    // Use estimated cost if it's within 30% of calculated cost (user's estimate is respected)
    // Otherwise use calculated cost
    const costDifference = Math.abs(calculatedOptimizedCost - estimatedCost);
    const optimizedCost = (costDifference <= estimatedCost * 0.3) 
      ? estimatedCost  // Use user's estimate if close
      : calculatedOptimizedCost; // Use calculated if very different

    const pool = await Pool.create({
      creatorId: req.user.id,
      date,
      route: {
        from: route.from,
        to: route.to,
        fromPincode: route.fromPincode,
        toPincode: route.toPincode,
        fromCoordinates: fromCoords,
        toCoordinates: toCoords,
        optimizedRoute: {
          waypoints: [
            { lat: fromCoords.lat, lng: fromCoords.lng, address: route.from, farmerId: req.user.id },
            { lat: toCoords.lat, lng: toCoords.lng, address: route.to }
          ],
          distance: routeData.distance,
          duration: routeData.duration,
          geometry: routeData.geometry
        }
      },
      capacity,
      totalSpace,
      creatorSpaceRequired,
      estimatedCost,
      optimizedCost,
      weather: {
        ...weather,
        isSuitable: isWeatherSuitable(weather),
        checkedAt: new Date()
      },
      optimization: {
        algorithm: 'TSP',
        optimizedAt: new Date(),
        savings: estimatedCost - optimizedCost
      },
      // Set initial cost breakdown for single farmer (creator)
      // Cost is proportional to space used
      costBreakdown: {
        [req.user.id.toString()]: optimizedCost || estimatedCost
      },
      notes
    });

    await pool.populate('creatorId', 'name phone location.village');

    res.status(201).json({
      success: true,
      message: 'Optimized pool created successfully',
      data: pool
    });
  } catch (error) {
    console.error('Create optimized pool error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating optimized pool',
      error: error.message
    });
  }
};

/**
 * Optimize existing pool when farmers join
 */
exports.optimizePool = async (req, res) => {
  try {
    const pool = await Pool.findById(req.params.id)
      .populate('creatorId', 'location')
      .populate('joinedFarmers.farmerId', 'location');

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    // Get all participants (creator + joined farmers) with space and route info
    const participants = [
      {
        id: pool.creatorId._id.toString(),
        fromLocation: {
          lat: pool.route.fromCoordinates?.lat || 0,
          lng: pool.route.fromCoordinates?.lng || 0
        },
        toLocation: pool.route.toCoordinates || null,
        spaceRequired: pool.creatorSpaceRequired || 0,
        farmer: pool.creatorId
      }
    ];

    // Add joined farmers with their locations and space
    for (const joined of pool.joinedFarmers) {
      const farmer = joined.farmerId;
      const fromCoords = joined.fromCoordinates || await pincodeToCoordinates(joined.fromPincode || farmer.location.pincode);
      const toCoords = joined.toCoordinates || null;
      
      participants.push({
        id: farmer._id.toString(),
        fromLocation: fromCoords,
        toLocation: toCoords,
        spaceRequired: joined.spaceRequired || 0,
        farmer: farmer,
        pickupLocation: joined.pickupLocation || fromCoords
      });
    }

    // Get destination coordinates
    const destination = pool.route.toCoordinates || await pincodeToCoordinates(pool.route.toPincode || pool.route.fromPincode);

    // Solve VRP
    const depot = {
      lat: pool.route.fromCoordinates?.lat || 0,
      lng: pool.route.fromCoordinates?.lng || 0
    };

    const customers = participants.slice(1).map(p => ({
      id: p.id,
      lat: p.fromLocation.lat,
      lng: p.fromLocation.lng,
      farmer: p.farmer
    }));

    const vrpSolution = solveVRP(depot, customers, pool.capacity);

    // Build optimized route waypoints from VRP solution
    // VRP solution returns routes as arrays of points [depot, ...customers, depot]
    const route = vrpSolution.routes[0] || [];
    
    // Filter out depot points and build waypoints
    const waypoints = [];
    route.forEach((point, idx) => {
      // Skip if it's the depot (first or last point)
      if (idx === 0 || idx === route.length - 1) return;
      
      // Find matching participant
      const participant = participants.find(p => 
        Math.abs(p.fromLocation.lat - point.lat) < 0.01 && 
        Math.abs(p.fromLocation.lng - point.lng) < 0.01
      );
      
      if (participant) {
        waypoints.push({
          lat: point.lat,
          lng: point.lng,
          address: participant.farmer?.location?.village || 'Unknown',
          farmerId: participant.id,
          order: waypoints.length
        });
      }
    });

    // If no waypoints from VRP, use participants directly
    if (waypoints.length === 0) {
      participants.slice(1).forEach((p, idx) => {
        waypoints.push({
          lat: p.fromLocation.lat,
          lng: p.fromLocation.lng,
          address: p.farmer?.location?.village || 'Unknown',
          farmerId: p.id,
          order: idx
        });
      });
    }

    // Add destination
    waypoints.push({
      lat: destination.lat,
      lng: destination.lng,
      address: pool.route.to,
      order: waypoints.length
    });

    // Get optimized route geometry
    const optimizedRouteData = await getOptimizedRoute(waypoints.slice(0, -1).map(w => ({ lat: w.lat, lng: w.lng })));

    // Calculate space-based cost distribution
    const totalCost = pool.optimizedCost || pool.estimatedCost;
    const totalSpaceUsed = participants.reduce((sum, p) => sum + (p.spaceRequired || 0), 0);
    
    // Calculate Shapley values for route contribution
    const shapleyValues = calculatePoolingShapleyValue(participants.map(p => ({
      id: p.id,
      location: p.fromLocation,
      farmer: p.farmer
    })), pool.route, totalCost);
    
    // Adjust Shapley values by space proportion
    // Combine route contribution (60%) with space proportion (40%)
    const spaceBasedCosts = {};
    participants.forEach(p => {
      const spaceProportion = totalSpaceUsed > 0 ? (p.spaceRequired || 0) / totalSpaceUsed : 1 / participants.length;
      const routeShare = shapleyValues[p.id] || (totalCost / participants.length);
      const spaceShare = totalCost * spaceProportion;
      // Weighted combination: 40% space-based, 60% route-based
      spaceBasedCosts[p.id] = (spaceShare * 0.4) + (routeShare * 0.6);
    });
    
    // Normalize to ensure total equals totalCost
    const currentTotal = Object.values(spaceBasedCosts).reduce((a, b) => a + b, 0);
    if (currentTotal > 0 && Math.abs(currentTotal - totalCost) > 0.01) {
      const factor = totalCost / currentTotal;
      Object.keys(spaceBasedCosts).forEach(id => {
        spaceBasedCosts[id] = Math.round(spaceBasedCosts[id] * factor * 100) / 100;
      });
    }
    
    const finalShapleyValues = spaceBasedCosts;

    // Update pool with optimization
    pool.route.optimizedRoute = {
      waypoints,
      distance: optimizedRouteData.distance || vrpSolution.totalDistance,
      duration: optimizedRouteData.duration || 0,
      geometry: optimizedRouteData.geometry
    };

    pool.optimizedCost = calculateRouteCost(
      pool.route.optimizedRoute.distance,
      10,
      { weatherRisk: !pool.weather?.isSuitable }
    );

    // Update cost breakdown
    // Store cost breakdown as object (not Map) for JSON serialization
    pool.costBreakdown = {};
    Object.entries(finalShapleyValues).forEach(([farmerId, cost]) => {
      pool.costBreakdown[farmerId] = cost;
    });

    pool.optimization = {
      algorithm: 'VRP',
      optimizedAt: new Date(),
      savings: pool.estimatedCost - pool.optimizedCost
    };

    pool.status = 'Open'; // Reset from 'Optimizing' if it was set

    await pool.save();
    await pool.populate('creatorId joinedFarmers.farmerId', 'name phone location.village');

    res.status(200).json({
      success: true,
      message: 'Pool optimized successfully',
      data: pool
    });
  } catch (error) {
    console.error('Optimize pool error:', error);
    res.status(500).json({
      success: false,
      message: 'Error optimizing pool',
      error: error.message
    });
  }
};

/**
 * Join pool with dynamic route update
 */
exports.joinPoolOptimized = async (req, res) => {
  try {
    const { spaceRequired, fromPincode, toPincode } = req.body;

    // Validate space requirement
    if (!spaceRequired || spaceRequired <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Space requirement is required and must be greater than 0'
      });
    }

    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    if (pool.status !== 'Open') {
      return res.status(400).json({
        success: false,
        message: 'This pool is not accepting new members'
      });
    }

    const alreadyJoined = pool.joinedFarmers.some(
      farmer => farmer.farmerId.toString() === req.user.id
    );
    const isCreator = pool.creatorId.toString() === req.user.id;

    if (alreadyJoined || isCreator) {
      return res.status(400).json({
        success: false,
        message: 'You are already part of this pool'
      });
    }

    // Check farmer capacity
    const currentCount = pool.joinedFarmers.length + 1;
    if (currentCount >= pool.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Pool is already full (farmer limit reached)'
      });
    }

    // Check space availability
    const creatorSpace = pool.creatorSpaceRequired || 0;
    const joinedSpace = pool.joinedFarmers.reduce((sum, farmer) => sum + (farmer.spaceRequired || 0), 0);
    const totalSpaceUsed = creatorSpace + joinedSpace;
    const availableSpace = (pool.totalSpace || 0) - totalSpaceUsed;

    if (spaceRequired > availableSpace) {
      return res.status(400).json({
        success: false,
        message: `Insufficient space. Available: ${availableSpace.toFixed(2)} tons, Required: ${spaceRequired.toFixed(2)} tons`
      });
    }

    // Get coordinates for farmer's pickup location
    // Use fromPincode if provided, otherwise use user's location pincode
    const pickupPincode = fromPincode || req.user.location.pincode;
    const farmerFromCoords = await pincodeToCoordinates(pickupPincode);
    
    // Get coordinates for farmer's destination if provided
    let farmerToCoords = null;
    if (toPincode) {
      farmerToCoords = await pincodeToCoordinates(toPincode);
    }

    // ROUTE FEASIBILITY VALIDATION
    // Check if joining creates a reasonable route (not too much detour)
    try {
      // Get current pool route distance
      const poolFromCoords = pool.route.fromCoordinates;
      const poolToCoords = pool.route.toCoordinates || await pincodeToCoordinates(pool.route.toPincode || pool.route.fromPincode);
      
      // Calculate current pool route distance
      const currentRoute = await getRoute(
        poolFromCoords.lat,
        poolFromCoords.lng,
        poolToCoords.lat,
        poolToCoords.lng
      );
      const currentDistance = currentRoute.distance;

      // Calculate potential new route
      // Build waypoints: pool origin, farmer origin, pool destination, farmer destination (if different)
      const waypoints = [
        { lat: poolFromCoords.lat, lng: poolFromCoords.lng }, // Pool origin
        { lat: farmerFromCoords.lat, lng: farmerFromCoords.lng }, // Farmer origin
      ];
      
      // Add destinations
      const destinations = [poolToCoords];
      if (farmerToCoords) {
        // Check if farmer destination is different
        const destDistance = calculateDistance(
          poolToCoords.lat,
          poolToCoords.lng,
          farmerToCoords.lat,
          farmerToCoords.lng
        );
        if (destDistance > 10) { // Different destination if > 10km apart
          destinations.push(farmerToCoords);
        }
      }
      
      // Calculate optimized route distance
      const allWaypoints = [...waypoints, ...destinations];
      const newRoute = await getOptimizedRoute(allWaypoints.map(w => ({ lat: w.lat, lng: w.lng })));
      const newDistance = newRoute.distance || 0;

      // Calculate detour percentage
      const detourPercent = ((newDistance - currentDistance) / currentDistance) * 100;
      
      // Reject if detour is too large (>50% increase)
      if (detourPercent > 50) {
        return res.status(400).json({
          success: false,
          message: `Joining this pool would create an inefficient route (${detourPercent.toFixed(1)}% detour). Please find a more suitable pool.`
        });
      }

      // Check route logic: ensure origins come before destinations
      // Calculate if farmer's origin is between pool origin and destination
      const poolOriginToFarmerOrigin = calculateDistance(
        poolFromCoords.lat,
        poolFromCoords.lng,
        farmerFromCoords.lat,
        farmerFromCoords.lng
      );
      const poolOriginToPoolDest = calculateDistance(
        poolFromCoords.lat,
        poolFromCoords.lng,
        poolToCoords.lat,
        poolToCoords.lng
      );
      
      // If farmer origin is very far from pool route (>100km perpendicular), warn
      // This is a simplified check - in practice, we'd calculate perpendicular distance
      if (poolOriginToFarmerOrigin > poolOriginToPoolDest * 1.5) {
        // Farmer origin is much further than pool destination - might be inefficient
        // But allow it if detour is still reasonable
        if (detourPercent > 30) {
          return res.status(400).json({
            success: false,
            message: `Your pickup location is too far from the pool route. This would create an inefficient route.`
          });
        }
      }
    } catch (routeValidationError) {
      // If route validation fails, log but don't block (fallback to allow join)
      console.warn('Route feasibility check failed:', routeValidationError.message);
      // Continue with join - validation is advisory, not mandatory
    }

    // Add farmer to pool with space and optional route info
    pool.joinedFarmers.push({
      farmerId: req.user.id,
      joinedAt: new Date(),
      spaceRequired,
      fromPincode: pickupPincode,
      toPincode: toPincode || null,
      fromCoordinates: farmerFromCoords,
      toCoordinates: farmerToCoords,
      pickupLocation: {
        lat: farmerFromCoords.lat,
        lng: farmerFromCoords.lng,
        address: `${req.user.location.village}, ${req.user.location.district}`
      }
    });

    // Set status to optimizing
    pool.status = 'Optimizing';
    await pool.save();

    // Optimize pool with new member (async, don't wait)
    setTimeout(async () => {
      try {
        const poolToOptimize = await Pool.findById(pool._id)
          .populate('creatorId', 'location')
          .populate('joinedFarmers.farmerId', 'location');
        
        if (!poolToOptimize) return;

        // Get all participants with their origins and destinations
        const participants = [
          {
            id: poolToOptimize.creatorId._id.toString(),
            fromLocation: {
              lat: poolToOptimize.route.fromCoordinates?.lat || 0,
              lng: poolToOptimize.route.fromCoordinates?.lng || 0
            },
            toLocation: poolToOptimize.route.toCoordinates || null,
            toPincode: poolToOptimize.route.toPincode || null,
            spaceRequired: poolToOptimize.creatorSpaceRequired || 0,
            farmer: poolToOptimize.creatorId
          }
        ];

        // Add joined farmers with their origins and destinations
        for (const joined of poolToOptimize.joinedFarmers) {
          const farmer = joined.farmerId;
          const fromCoords = joined.fromCoordinates || await pincodeToCoordinates(joined.fromPincode || farmer.location.pincode);
          let toCoords = joined.toCoordinates || null;
          
          // If farmer has different destination, get its coordinates
          if (joined.toPincode && !toCoords) {
            toCoords = await pincodeToCoordinates(joined.toPincode);
          }
          
          participants.push({
            id: farmer._id.toString(),
            fromLocation: fromCoords,
            toLocation: toCoords,
            toPincode: joined.toPincode || null,
            spaceRequired: joined.spaceRequired || 0,
            farmer: farmer
          });
        }

        // Collect all unique destinations
        const destinations = [];
        const destinationMap = new Map();
        
        // Add creator's destination
        if (poolToOptimize.route.toCoordinates) {
          const destKey = `${poolToOptimize.route.toCoordinates.lat},${poolToOptimize.route.toCoordinates.lng}`;
          if (!destinationMap.has(destKey)) {
            destinations.push({
              ...poolToOptimize.route.toCoordinates,
              address: poolToOptimize.route.to,
              pincode: poolToOptimize.route.toPincode
            });
            destinationMap.set(destKey, true);
          }
        }
        
        // Add joined farmers' destinations
        for (const joined of poolToOptimize.joinedFarmers) {
          if (joined.toCoordinates) {
            const destKey = `${joined.toCoordinates.lat},${joined.toCoordinates.lng}`;
            if (!destinationMap.has(destKey)) {
              destinations.push({
                ...joined.toCoordinates,
                address: joined.toPincode ? `Destination (${joined.toPincode})` : 'Destination',
                pincode: joined.toPincode
              });
              destinationMap.set(destKey, true);
            }
          }
        }

        // If no specific destinations, use creator's destination as default
        const defaultDestination = poolToOptimize.route.toCoordinates || 
          await pincodeToCoordinates(poolToOptimize.route.toPincode || poolToOptimize.route.fromPincode);

        // Build logical sequential route: origins in order, then destinations in order
        // Strategy: Optimize pickup order first, then optimize delivery order
        
        // Step 1: Optimize pickup order (origins)
        const origins = [
          {
            lat: poolToOptimize.route.fromCoordinates.lat,
            lng: poolToOptimize.route.fromCoordinates.lng,
            address: poolToOptimize.route.from,
            farmerId: poolToOptimize.creatorId._id.toString(),
            type: 'origin'
          }
        ];
        
        // Add joined farmers' origins
        for (const joined of poolToOptimize.joinedFarmers) {
          const fromCoords = joined.fromCoordinates || await pincodeToCoordinates(joined.fromPincode || joined.farmerId.location.pincode);
          origins.push({
            lat: fromCoords.lat,
            lng: fromCoords.lng,
            address: joined.pickupLocation?.address || `${joined.farmerId.location?.village || 'Unknown'}`,
            farmerId: joined.farmerId._id.toString(),
            type: 'origin'
          });
        }
        
        // Optimize pickup order using TSP (if multiple origins)
        let optimizedOrigins = origins;
        if (origins.length > 1) {
          const originCoords = origins.map(o => ({ lat: o.lat, lng: o.lng }));
          const originRoute = await getOptimizedRoute(originCoords);
          if (originRoute.waypointOrder && originRoute.waypointOrder.length > 0) {
            optimizedOrigins = originRoute.waypointOrder.map(idx => origins[idx]).filter(Boolean);
          }
        }
        
        // Step 2: Optimize delivery order (destinations)
        let optimizedDestinations = [];
        if (destinations.length === 1) {
          optimizedDestinations = destinations;
        } else if (destinations.length > 1) {
          // Optimize destination order starting from last pickup point
          const lastOrigin = optimizedOrigins[optimizedOrigins.length - 1];
          const destCoords = destinations.map(d => ({ lat: d.lat, lng: d.lng }));
          const destRoute = await getOptimizedRoute([{ lat: lastOrigin.lat, lng: lastOrigin.lng }, ...destCoords]);
          if (destRoute.waypointOrder && destRoute.waypointOrder.length > 1) {
            // Skip first waypoint (it's the origin), get destination order
            const destOrder = destRoute.waypointOrder.slice(1).map(idx => idx - 1).filter(idx => idx >= 0 && idx < destinations.length);
            optimizedDestinations = destOrder.map(idx => destinations[idx]).filter(Boolean);
            // Add any destinations not in the optimized order
            destinations.forEach((dest, idx) => {
              if (!destOrder.includes(idx)) {
                optimizedDestinations.push(dest);
              }
            });
          } else {
            optimizedDestinations = destinations;
          }
        } else {
          // No specific destinations, use default
          optimizedDestinations = [{
            lat: defaultDestination.lat,
            lng: defaultDestination.lng,
            address: poolToOptimize.route.to,
            pincode: poolToOptimize.route.toPincode
          }];
        }
        
        // Step 3: Build final waypoints: optimized origins, then optimized destinations
        const waypoints = [];
        
        // Add optimized origins
        optimizedOrigins.forEach((origin, idx) => {
          waypoints.push({
            lat: origin.lat,
            lng: origin.lng,
            address: origin.address,
            farmerId: origin.farmerId,
            order: idx,
            type: 'origin'
          });
        });
        
        // Add optimized destinations
        optimizedDestinations.forEach((dest, idx) => {
          waypoints.push({
            lat: dest.lat,
            lng: dest.lng,
            address: dest.address || dest.pincode || 'Destination',
            order: waypoints.length,
            type: 'destination'
          });
        });

        // Ensure we have waypoints (fallback if optimization failed)
        if (waypoints.length === 0) {
          // Fallback: add all origins in order
          optimizedOrigins.forEach((origin, idx) => {
            waypoints.push({
              lat: origin.lat,
              lng: origin.lng,
              address: origin.address,
              farmerId: origin.farmerId,
              order: idx,
              type: 'origin'
            });
          });
          
          // Add destinations
          optimizedDestinations.forEach((dest, idx) => {
            waypoints.push({
              lat: dest.lat,
              lng: dest.lng,
              address: dest.address || dest.pincode || 'Destination',
              order: waypoints.length,
              type: 'destination'
            });
          });
        }

        // Calculate route distance for all waypoints
        const routeWaypoints = waypoints.map(w => ({ lat: w.lat, lng: w.lng }));
        const optimizedRouteData = await getOptimizedRoute(routeWaypoints);
        
        // Calculate total cost based on route distance
        const calculatedCost = calculateRouteCost(
          optimizedRouteData.distance || 0,
          10,
          { weatherRisk: !poolToOptimize.weather?.isSuitable }
        );
        
        // Use estimated cost as base if calculated is within 30%, otherwise use calculated
        const costDifference = Math.abs(calculatedCost - poolToOptimize.estimatedCost);
        poolToOptimize.optimizedCost = (costDifference <= poolToOptimize.estimatedCost * 0.3) 
          ? poolToOptimize.estimatedCost
          : calculatedCost;
        
        const totalCost = poolToOptimize.optimizedCost || poolToOptimize.estimatedCost;
        
        // Calculate space-based cost distribution
        // First, calculate base cost per ton
        const totalSpaceUsed = participants.reduce((sum, p) => sum + (p.spaceRequired || 0), 0);
        const costPerTon = totalSpaceUsed > 0 ? totalCost / totalSpaceUsed : totalCost;
        
        // Calculate Shapley values for route contribution
        const shapleyValues = calculatePoolingShapleyValue(participants, poolToOptimize.route, totalCost);
        
        // Adjust Shapley values by space proportion
        // Combine route contribution (60%) with space proportion (40%)
        const spaceBasedCosts = {};
        participants.forEach(p => {
          const spaceProportion = totalSpaceUsed > 0 ? (p.spaceRequired || 0) / totalSpaceUsed : 1 / participants.length;
          const routeShare = shapleyValues[p.id] || (totalCost / participants.length);
          const spaceShare = totalCost * spaceProportion;
          // Weighted combination: 40% space-based, 60% route-based
          spaceBasedCosts[p.id] = (spaceShare * 0.4) + (routeShare * 0.6);
        });
        
        // Normalize to ensure total equals totalCost
        const currentTotal = Object.values(spaceBasedCosts).reduce((a, b) => a + b, 0);
        if (currentTotal > 0 && Math.abs(currentTotal - totalCost) > 0.01) {
          const factor = totalCost / currentTotal;
          Object.keys(spaceBasedCosts).forEach(id => {
            spaceBasedCosts[id] = Math.round(spaceBasedCosts[id] * factor * 100) / 100;
          });
        }
        
        const finalShapleyValues = spaceBasedCosts;

        poolToOptimize.route.optimizedRoute = {
          waypoints,
          distance: optimizedRouteData.distance || vrpSolution.totalDistance,
          duration: optimizedRouteData.duration || 0,
          geometry: optimizedRouteData.geometry || null
        };

        // Store cost breakdown as object (not Map) for JSON serialization
        poolToOptimize.costBreakdown = {};
        Object.entries(shapleyValues).forEach(([farmerId, cost]) => {
          if (farmerId && typeof cost === 'number' && !isNaN(cost)) {
            poolToOptimize.costBreakdown[farmerId] = Math.round(cost * 100) / 100;
          }
        });

        poolToOptimize.optimization = {
          algorithm: 'VRP',
          optimizedAt: new Date(),
          savings: poolToOptimize.estimatedCost - poolToOptimize.optimizedCost
        };

        poolToOptimize.status = 'Open';
        await poolToOptimize.save();
      } catch (err) {
        console.error('Background optimization error:', err);
        // Reset status on error
        const poolToReset = await Pool.findById(pool._id);
        if (poolToReset) {
          poolToReset.status = 'Open';
          await poolToReset.save();
        }
      }
    }, 100);

    await pool.populate('creatorId joinedFarmers.farmerId', 'name phone location.village');

    res.status(200).json({
      success: true,
      message: 'Successfully joined the pool. Route optimization in progress.',
      data: pool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error joining pool',
      error: error.message
    });
  }
};

/**
 * Get nearby pools with route similarity matching
 */
exports.getNearbyPoolsOptimized = async (req, res) => {
  try {
    const { pincode, date, destinationPincode, maxDistance } = req.query;
    const searchPincode = pincode || req.user.location.pincode;
    const distanceKm = maxDistance ? parseInt(maxDistance) : 500; // Increased to 500km for cross-state pooling

    // Base query - show all open pools
    const query = {
      status: { $in: ['Open', 'Optimizing'] }
    };

    // Date filter
    if (date) {
      const searchDate = new Date(date);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = {
        $gte: searchDate,
        $lt: nextDay
      };
    } else {
      query.date = { $gte: new Date() };
    }

    // If destination provided, we'll filter by distance later (not exact match)
    // This allows finding pools going to nearby destinations (within 100km)

    const pools = await Pool.find(query)
      .populate('creatorId', 'name phone location.village location.pincode')
      .populate('joinedFarmers.farmerId', 'name location.village location.pincode')
      .sort({ date: 1 });

    // Filter out pools created by current user and calculate distances
    let userCoords;
    try {
      userCoords = await pincodeToCoordinates(searchPincode);
    } catch (error) {
      console.error('Geocoding error for user pincode:', error);
      userCoords = { lat: 28.6139, lng: 77.2090 }; // Delhi default
    }
    
    let userDestCoords = null;
    if (destinationPincode) {
      try {
        userDestCoords = await pincodeToCoordinates(destinationPincode);
      } catch (error) {
        console.error('Geocoding error for destination:', error);
      }
    }
    
    const poolsWithDistance = [];

    for (const pool of pools) {
      // Skip pools created by current user
      const creatorId = pool.creatorId._id ? pool.creatorId._id.toString() : pool.creatorId.toString();
      if (creatorId === req.user.id.toString()) {
        continue;
      }

      let shouldInclude = false;
      let distanceFromUser = null;
      let destinationSimilarity = null;

      // If destination is provided, prioritize destination matching
      if (destinationPincode) {
        // First check: exact pincode match (fastest and most reliable)
        if (pool.route.toPincode === destinationPincode) {
          shouldInclude = true;
          destinationSimilarity = 100;
          
          // Calculate distance from user's starting point
          if (pool.route.fromCoordinates) {
            distanceFromUser = calculateDistance(
              userCoords.lat,
              userCoords.lng,
              pool.route.fromCoordinates.lat,
              pool.route.fromCoordinates.lng
            );
          }
        } else if (userDestCoords) {
          // Second check: coordinate-based distance matching
          let poolDestCoords = pool.route.toCoordinates;
          
          // If toCoordinates not set, try to get from toPincode
          if (!poolDestCoords && pool.route.toPincode) {
            try {
              poolDestCoords = await pincodeToCoordinates(pool.route.toPincode);
            } catch (error) {
              console.error('Error geocoding pool destination:', error);
            }
          }
          
          // If we have destination coordinates, calculate similarity
          if (poolDestCoords && poolDestCoords.lat) {
            const destDistance = calculateDistance(
              userDestCoords.lat,
              userDestCoords.lng,
              poolDestCoords.lat,
              poolDestCoords.lng
            );
            
            // If destinations are close (within 100km), include the pool
            // This allows Haryana→Bangalore and MP→Bangalore to match
            if (destDistance <= 100) {
              shouldInclude = true;
              destinationSimilarity = Math.max(0, 100 - (destDistance / 100 * 100));
              
              // Also calculate distance from user's starting point
              if (pool.route.fromCoordinates) {
                distanceFromUser = calculateDistance(
                  userCoords.lat,
                  userCoords.lng,
                  pool.route.fromCoordinates.lat,
                  pool.route.fromCoordinates.lng
                );
              }
            }
          }
        }
      } else {
        // No destination filter - SHOW ALL POOLS (allows cross-destination matching)
        // This enables Delhi→Bangalore and Haryana→MP to see each other
        shouldInclude = true;
        
        // Calculate distance from user's starting point for sorting
        if (pool.route.fromCoordinates && pool.route.fromCoordinates.lat) {
          distanceFromUser = calculateDistance(
            userCoords.lat,
            userCoords.lng,
            pool.route.fromCoordinates.lat,
            pool.route.fromCoordinates.lng
          );
        } else {
          // If no coordinates, set a high distance so it sorts last
          distanceFromUser = 999;
        }
      }

      if (shouldInclude) {
        pool.distanceFromUser = distanceFromUser;
        pool.destinationSimilarity = destinationSimilarity;
        poolsWithDistance.push(pool);
      }
    }

    // Sort by destination similarity (if provided), then by distance, then by date
    poolsWithDistance.sort((a, b) => {
      // If destination matching, prioritize similarity
      if (destinationPincode) {
        const simA = a.destinationSimilarity || 0;
        const simB = b.destinationSimilarity || 0;
        if (Math.abs(simA - simB) > 5) {
          return simB - simA; // Higher similarity first
        }
      }
      
      // Then by distance from origin
      const distA = a.distanceFromUser || 999;
      const distB = b.distanceFromUser || 999;
      if (Math.abs(distA - distB) > 10) {
        return distA - distB;
      }
      
      // Finally by date
      return new Date(a.date) - new Date(b.date);
    });

    res.status(200).json({
      success: true,
      count: poolsWithDistance.length,
      data: poolsWithDistance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching pools',
      error: error.message
    });
  }
};

/**
 * Auto-match farmers to pools using clustering and matching
 */
exports.autoMatchPools = async (req, res) => {
  try {
    const { date, pincode } = req.query;
    const searchPincode = pincode || req.user.location.pincode;

    // Get all open pools for the date
    const query = {
      status: 'Open',
      date: date ? new Date(date) : { $gte: new Date() }
    };

    const pools = await Pool.find(query)
      .populate('creatorId', 'location')
      .populate('joinedFarmers.farmerId', 'location');

    if (pools.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No pools available for matching',
        matches: []
      });
    }

    // Get current user's route
    const userCoords = await pincodeToCoordinates(req.user.location.pincode);
    const userRoute = {
      from: { lat: userCoords.lat, lng: userCoords.lng },
      to: { lat: userCoords.lat, lng: userCoords.lng } // Will be updated if destination provided
    };

    // Match user to pools
    const matches = matchFarmersToPools(
      [{ id: req.user.id, route: userRoute }],
      pools,
      50 // 50% similarity threshold
    );

    res.status(200).json({
      success: true,
      matches: matches.map(m => ({
        pool: m.pool,
        similarity: m.similarity,
        recommendation: m.similarity >= 70 ? 'high' : m.similarity >= 50 ? 'medium' : 'low'
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error matching pools',
      error: error.message
    });
  }
};

/**
 * Get pool with weather and optimization details
 */
exports.getPoolDetails = async (req, res) => {
  try {
    const pool = await Pool.findById(req.params.id)
      .populate('creatorId', 'name phone location.village location.district')
      .populate('joinedFarmers.farmerId', 'name phone location.village location.district');

    if (!pool) {
      return res.status(404).json({
        success: false,
        message: 'Pool not found'
      });
    }

    // Refresh weather if needed (older than 1 hour)
    const weatherAge = pool.weather?.checkedAt 
      ? (new Date() - new Date(pool.weather.checkedAt)) / (1000 * 60 * 60)
      : Infinity;

    if (weatherAge > 1) {
      const weather = await getWeatherForecast(pool.route.fromPincode, pool.date);
      pool.weather = {
        ...weather,
        isSuitable: isWeatherSuitable(weather),
        checkedAt: new Date()
      };
      await pool.save();
    }

    res.status(200).json({
      success: true,
      data: pool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching pool details',
      error: error.message
    });
  }
};

