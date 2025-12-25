/**
 * Shapley Value calculation for fair cost splitting
 * Ensures each farmer pays a fair share based on their contribution
 */

/**
 * Calculate Shapley value for each participant
 * Shapley value = average marginal contribution across all permutations
 */
const calculateShapleyValue = (participants, totalCost, distanceMatrix) => {
  if (participants.length === 0) return {};
  if (participants.length === 1) {
    return { [participants[0].id]: totalCost };
  }
  
  const shapleyValues = {};
  participants.forEach(p => {
    shapleyValues[p.id] = 0;
  });
  
  // Generate all permutations (for small groups)
  const permutations = generatePermutations(participants);
  
  permutations.forEach(permutation => {
    let cumulativeCost = 0;
    const previousSet = [];
    
    permutation.forEach((participant, idx) => {
      // Calculate marginal cost of adding this participant
      const currentSet = [...previousSet, participant];
      const costWith = calculateSubsetCost(currentSet, distanceMatrix);
      const costWithout = calculateSubsetCost(previousSet, distanceMatrix);
      const marginalCost = costWith - costWithout;
      
      shapleyValues[participant.id] += marginalCost;
      cumulativeCost = costWith;
      previousSet.push(participant);
    });
  });
  
  // Average over all permutations
  const numPermutations = permutations.length;
  Object.keys(shapleyValues).forEach(id => {
    shapleyValues[id] = shapleyValues[id] / numPermutations;
  });
  
  // Normalize to ensure total equals totalCost
  const sum = Object.values(shapleyValues).reduce((a, b) => a + b, 0);
  if (sum > 0) {
    const factor = totalCost / sum;
    Object.keys(shapleyValues).forEach(id => {
      shapleyValues[id] = Math.round(shapleyValues[id] * factor * 100) / 100;
    });
  }
  
  return shapleyValues;
};

/**
 * Generate all permutations of participants
 * For large groups, use sampling instead
 */
const generatePermutations = (items) => {
  if (items.length <= 1) return [items];
  if (items.length > 6) {
    // For large groups, use Monte Carlo sampling
    return monteCarloPermutations(items, 100);
  }
  
  const permutations = [];
  
  const permute = (arr, m = []) => {
    if (arr.length === 0) {
      permutations.push(m);
    } else {
      for (let i = 0; i < arr.length; i++) {
        const curr = arr.slice();
        const next = curr.splice(i, 1);
        permute(curr.slice(), m.concat(next));
      }
    }
  };
  
  permute(items);
  return permutations;
};

/**
 * Monte Carlo sampling for large groups
 */
const monteCarloPermutations = (items, sampleSize) => {
  const permutations = [];
  
  for (let i = 0; i < sampleSize; i++) {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    permutations.push(shuffled);
  }
  
  return permutations;
};

/**
 * Calculate cost for a subset of participants
 */
const calculateSubsetCost = (subset, distanceMatrix) => {
  if (subset.length === 0) return 0;
  if (subset.length === 1) return subset[0].baseCost || 0;
  
  // Calculate route cost for subset
  // This is simplified - in practice, would solve TSP for the subset
  let cost = 0;
  
  for (let i = 0; i < subset.length - 1; i++) {
    const from = subset[i];
    const to = subset[i + 1];
    const dist = distanceMatrix[from.id]?.[to.id] || 0;
    cost += dist * 10; // Base cost per km
  }
  
  // Add base cost for each participant
  subset.forEach(p => {
    cost += p.baseCost || 0;
  });
  
  return cost;
};

/**
 * Simplified Shapley value for transport pooling
 * Uses distance-based contribution
 */
const calculatePoolingShapleyValue = (participants, route, totalCost) => {
  if (!participants || participants.length === 0) {
    return {};
  }
  
  if (participants.length === 1) {
    return { [participants[0].id]: totalCost };
  }
  
  // Calculate distance contribution for each participant
  const contributions = {};
  let totalContribution = 0;
  
  // Ensure all participants have IDs, even if location data is missing
  const participantsWithIds = participants.filter(p => p && p.id);
  
  if (participantsWithIds.length === 0) {
    return {};
  }
  
  // Separate valid location participants from those without
  const validParticipants = participantsWithIds.filter(p => 
    p.location && 
    typeof p.location.lat === 'number' && 
    typeof p.location.lng === 'number' &&
    !isNaN(p.location.lat) && 
    !isNaN(p.location.lng) &&
    p.location.lat !== 0 && 
    p.location.lng !== 0
  );
  
  // If no valid location data, do equal split for all participants
  if (validParticipants.length === 0) {
    const shapleyValues = {};
    const equalShare = totalCost / participantsWithIds.length;
    participantsWithIds.forEach(p => {
      shapleyValues[p.id] = Math.round(equalShare * 100) / 100;
    });
    return shapleyValues;
  }
  
  // If some have valid locations and some don't, assign equal share to those without
  const participantsWithoutLocation = participantsWithIds.filter(p => 
    !validParticipants.find(vp => vp.id === p.id)
  );
  
  // Calculate contributions based on route distances
  validParticipants.forEach((participant, idx) => {
    let contribution = 0;
    
    if (validParticipants.length === 1) {
      contribution = totalCost;
    } else if (idx === 0) {
      // First participant (creator): pays base share + distance to next
      if (validParticipants.length > 1) {
        const next = validParticipants[1];
        const dist = calculateDistance(
          participant.location.lat,
          participant.location.lng,
          next.location.lat,
          next.location.lng
        );
        contribution = Math.max(dist * 8, totalCost * 0.25); // At least 25%
      } else {
        contribution = totalCost;
      }
    } else if (idx === validParticipants.length - 1) {
      // Last participant: distance from previous to them
      const prev = validParticipants[idx - 1];
      const dist = calculateDistance(
        prev.location.lat,
        prev.location.lng,
        participant.location.lat,
        participant.location.lng
      );
      contribution = Math.max(dist * 8, totalCost * 0.25); // At least 25%
    } else {
      // Middle participant: marginal distance added (detour cost)
      const prev = validParticipants[idx - 1];
      const next = validParticipants[idx + 1];
      const directDist = calculateDistance(
        prev.location.lat,
        prev.location.lng,
        next.location.lat,
        next.location.lng
      );
      const viaDist = calculateDistance(
        prev.location.lat,
        prev.location.lng,
        participant.location.lat,
        participant.location.lng
      ) + calculateDistance(
        participant.location.lat,
        participant.location.lng,
        next.location.lat,
        next.location.lng
      );
      const extraDist = Math.max(0, viaDist - directDist);
      contribution = Math.max(extraDist * 8, totalCost * 0.2); // At least 20%
    }
    
    contributions[participant.id] = contribution;
    totalContribution += contribution;
  });
  
  // Distribute cost proportionally based on contributions
  const shapleyValues = {};
  
  // First, calculate shares for participants with valid locations
  if (totalContribution > 0 && validParticipants.length > 0) {
    // Reserve some cost for participants without location (if any)
    const costForValidParticipants = participantsWithoutLocation.length > 0 
      ? totalCost * 0.9  // Reserve 10% for those without location
      : totalCost;
    
    validParticipants.forEach(p => {
      const share = (contributions[p.id] / totalContribution) * costForValidParticipants;
      shapleyValues[p.id] = Math.round(share * 100) / 100;
    });
  }
  
  // Assign equal share to participants without valid location
  if (participantsWithoutLocation.length > 0) {
    const usedCost = Object.values(shapleyValues).reduce((a, b) => a + b, 0);
    const remainingCost = totalCost - usedCost;
    const equalShareForRest = remainingCost / participantsWithoutLocation.length;
    
    participantsWithoutLocation.forEach(p => {
      shapleyValues[p.id] = Math.round(equalShareForRest * 100) / 100;
    });
  }
  
  // Ensure all participants have an entry
  participantsWithIds.forEach(p => {
    if (!shapleyValues[p.id]) {
      // Should not happen, but fallback to equal split
      const equalShare = totalCost / participantsWithIds.length;
      shapleyValues[p.id] = Math.round(equalShare * 100) / 100;
    }
  });
  
  // Normalize to ensure total equals totalCost (handle rounding errors)
  const currentTotal = Object.values(shapleyValues).reduce((a, b) => a + b, 0);
  if (currentTotal > 0 && Math.abs(currentTotal - totalCost) > 0.01) {
    const factor = totalCost / currentTotal;
    Object.keys(shapleyValues).forEach(id => {
      shapleyValues[id] = Math.round(shapleyValues[id] * factor * 100) / 100;
    });
    
    // Final adjustment for rounding errors
    const finalTotal = Object.values(shapleyValues).reduce((a, b) => a + b, 0);
    const finalAdjustment = totalCost - finalTotal;
    if (Math.abs(finalAdjustment) > 0.01) {
      const firstKey = Object.keys(shapleyValues)[0];
      if (firstKey) {
        shapleyValues[firstKey] = Math.round((shapleyValues[firstKey] + finalAdjustment) * 100) / 100;
      }
    }
  }
  
  return shapleyValues;
};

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

module.exports = {
  calculateShapleyValue,
  calculatePoolingShapleyValue
};


