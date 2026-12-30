import {
  haversineKm,
  pointToPolylineDistanceKm,
  timeToMinutes,
} from './routeService.js';
import {
  computeSegmentOccupancy,
  getAvailableSeatsForSegment,
} from './seatService.js';
import { calculateSegmentFare } from './fareService.js';

function textMatchScore(stop, queryText) {
  if (!queryText) return 0;
  const q = String(queryText).trim().toLowerCase();
  if (!q) return 0;
  const name = (stop.name || '').toLowerCase();
  const city = (stop.city || '').toLowerCase();
  if (name === q || city === q) return 1;
  if (name.includes(q) || q.includes(name)) return 0.85;
  if (city.includes(q) || q.includes(city)) return 0.72;
  return 0;
}

/**
 * Evaluate how well a ride matches a passenger's search query using:
 * - Stop ordering (pickup < dropoff)
 * - Road-route polyline proximity
 * - Overlap ratio along driver corridor
 * - Detour & additional travel time estimate
 * - Departure time compatibility
 * - Segment-level seat availability
 */
export function evaluateRideMatch(ride, bookingsForRide, search = {}) {
  const stops = ride.stops || [];
  if (stops.length < 2) return null;

  const {
    originLoc,
    destLoc,
    originText = '',
    destText = '',
    seatsNeeded = 1,
    preferredTime = '',
    maxDetourKm = 25,
    requestedDate = null,
  } = search;

  const hasOrigin = Boolean(originLoc || originText);
  const hasDest = Boolean(destLoc || destText);
  const occupancy = computeSegmentOccupancy(ride, bookingsForRide);

  // If browsing without specific origin/dest, return full route overview
  if (!hasOrigin && !hasDest) {
    const startIdx = 0;
    const endIdx = stops.length - 1;
    const availableSeats = getAvailableSeatsForSegment(ride, occupancy, startIdx, endIdx);
    const fareBreakdown = calculateSegmentFare(ride, startIdx, endIdx, seatsNeeded);
    return {
      isMatch: availableSeats >= seatsNeeded,
      isAlternative: false,
      matchPercentage: Math.min(99, 86 + Math.round((ride.driver?.reliabilityScore?.score || 85) / 10)),
      pickupStopIndex: startIdx,
      dropoffStopIndex: endIdx,
      pickupStop: stops[startIdx],
      dropoffStop: stops[endIdx],
      pickupProximityKm: 0,
      dropoffProximityKm: 0,
      detourKm: 0,
      additionalMinutes: 0,
      overlapRatio: 1,
      availableSeatsOnSegment: availableSeats,
      fareBreakdown,
      alternativeReasons: [],
    };
  }

  // Score every stop for pickup and dropoff suitability
  const pickupCandidates = stops.map((stop, idx) => {
    const txt = textMatchScore(stop, originText);
    const dist = originLoc ? haversineKm(originLoc, stop) : txt >= 0.85 ? 0 : 999;
    return { stop, idx, txt, dist };
  });

  const dropoffCandidates = stops.map((stop, idx) => {
    const txt = textMatchScore(stop, destText);
    const dist = destLoc ? haversineKm(destLoc, stop) : txt >= 0.85 ? 0 : 999;
    return { stop, idx, txt, dist };
  });

  // Also check proximity to the road polyline itself for corridor overlap detection
  const originPoly = originLoc && ride.routePolyline?.length
    ? pointToPolylineDistanceKm(originLoc, ride.routePolyline)
    : null;
  const destPoly = destLoc && ride.routePolyline?.length
    ? pointToPolylineDistanceKm(destLoc, ride.routePolyline)
    : null;

  const isIntercity = ride.category === 'intercity';
  const strictThresholdKm = isIntercity ? 12 : 4;
  const altThresholdKm = Math.max(maxDetourKm, isIntercity ? 38 : 14);

  let bestPair = null;

  for (const p of pickupCandidates) {
    if (p.idx >= stops.length - 1) continue;
    for (const d of dropoffCandidates) {
      if (d.idx <= p.idx) continue; // enforce route stop ordering!

      const pEffectiveDist = hasOrigin ? (p.txt >= 0.85 ? 0 : p.dist) : 0;
      const dEffectiveDist = hasDest ? (d.txt >= 0.85 ? 0 : d.dist) : 0;

      if (hasOrigin && pEffectiveDist > altThresholdKm && p.txt === 0) continue;
      if (hasDest && dEffectiveDist > altThresholdKm && d.txt === 0) continue;

      const availableSeats = getAvailableSeatsForSegment(ride, occupancy, p.idx, d.idx);
      const detourKm = Number((pEffectiveDist + dEffectiveDist).toFixed(1));
      const score =
        (hasOrigin ? Math.max(0, 45 - pEffectiveDist * 1.4) + p.txt * 25 : 40) +
        (hasDest ? Math.max(0, 45 - dEffectiveDist * 1.4) + d.txt * 25 : 40) +
        (availableSeats >= seatsNeeded ? 15 : -40);

      if (!bestPair || score > bestPair.score) {
        bestPair = { p, d, pEffectiveDist, dEffectiveDist, detourKm, availableSeats, score };
      }
    }
  }

  // Fallback check: directional polyline overlap even if intermediate stop wasn't explicitly named
  if (!bestPair && originPoly && destPoly && originPoly.distanceKm <= altThresholdKm && destPoly.distanceKm <= altThresholdKm) {
    if (originPoly.nearestIndex < destPoly.nearestIndex) {
      const pIdx = Math.max(
        0,
        Math.min(stops.length - 2, Math.floor((originPoly.nearestIndex / ride.routePolyline.length) * (stops.length - 1)))
      );
      const dIdx = Math.max(
        pIdx + 1,
        Math.min(stops.length - 1, Math.ceil((destPoly.nearestIndex / ride.routePolyline.length) * (stops.length - 1)))
      );
      const availableSeats = getAvailableSeatsForSegment(ride, occupancy, pIdx, dIdx);
      bestPair = {
        p: { stop: stops[pIdx], idx: pIdx, txt: 0, dist: originPoly.distanceKm },
        d: { stop: stops[dIdx], idx: dIdx, txt: 0, dist: destPoly.distanceKm },
        pEffectiveDist: originPoly.distanceKm,
        dEffectiveDist: destPoly.distanceKm,
        detourKm: Number((originPoly.distanceKm + destPoly.distanceKm).toFixed(1)),
        availableSeats,
        score: 40,
      };
    }
  }

  if (!bestPair || bestPair.availableSeats < seatsNeeded) return null;

  const { p, d, pEffectiveDist, dEffectiveDist, detourKm, availableSeats } = bestPair;

  // Compute time compatibility
  let timeDiffMinutes = 0;
  if (preferredTime && p.stop.estimatedTime) {
    timeDiffMinutes = Math.abs(timeToMinutes(p.stop.estimatedTime) - timeToMinutes(preferredTime));
  }

  // Date diff check for alternative date recommendations
  let dateDiffDays = 0;
  if (requestedDate && ride.departureDate) {
    const req = new Date(requestedDate);
    req.setHours(0, 0, 0, 0);
    const rd = new Date(ride.departureDate);
    rd.setHours(0, 0, 0, 0);
    dateDiffDays = Math.round((rd - req) / (1000 * 60 * 60 * 24));
  }

  // Route overlap ratio
  const passengerDirectKm =
    originLoc && destLoc
      ? Math.max(1, haversineKm(originLoc, destLoc) * (isIntercity ? 1.18 : 1.24))
      : Math.max(1, (d.stop.cumulativeDistanceKm || 0) - (p.stop.cumulativeDistanceKm || 0));
  const segKm = Math.max(1, (d.stop.cumulativeDistanceKm || 0) - (p.stop.cumulativeDistanceKm || 0));
  const overlapRatio = Number(Math.min(1, segKm / passengerDirectKm).toFixed(2));

  // Additional travel time estimate due to pickup/dropoff detour
  const avgKmh = isIntercity ? 48 : 26;
  const additionalMinutes = Math.round((detourKm / avgKmh) * 60);

  // Match percentage (0-99)
  const pickupScore = hasOrigin ? (p.txt >= 0.85 ? 100 : Math.max(15, 100 - pEffectiveDist * 3.2)) : 100;
  const dropScore = hasDest ? (d.txt >= 0.85 ? 100 : Math.max(15, 100 - dEffectiveDist * 3.2)) : 100;
  const timeScore = preferredTime ? Math.max(25, 100 - timeDiffMinutes * 0.4) : 95;
  const reliabilityFactor = ride.driver?.reliabilityScore?.score || 85;
  const matchPercentage = Math.round(
    Math.min(
      99,
      Math.max(
        35,
        pickupScore * 0.34 +
          dropScore * 0.34 +
          overlapRatio * 100 * 0.14 +
          timeScore * 0.10 +
          reliabilityFactor * 0.08 -
          Math.abs(dateDiffDays) * 12
      )
    )
  );

  const isExactPickup = !hasOrigin || p.txt >= 0.72 || pEffectiveDist <= strictThresholdKm;
  const isExactDrop = !hasDest || d.txt >= 0.72 || dEffectiveDist <= strictThresholdKm;
  const isExactDate = !requestedDate || dateDiffDays === 0;
  const isExactTime = !preferredTime || timeDiffMinutes <= 90;

  const isAlternative = !(isExactPickup && isExactDrop && isExactDate && isExactTime);
  const alternativeReasons = [];

  if (hasOrigin && !isExactPickup) {
    alternativeReasons.push(`Nearby pickup at ${p.stop.name} (${pEffectiveDist.toFixed(1)} km from your start)`);
  } else if (hasOrigin && p.idx > 0) {
    alternativeReasons.push(`Joins route cleanly at ${p.stop.name}`);
  }
  if (hasDest && !isExactDrop) {
    alternativeReasons.push(`Drops near your destination at ${d.stop.name} (${dEffectiveDist.toFixed(1)} km away)`);
  }
  if (!isExactDate && dateDiffDays !== 0) {
    alternativeReasons.push(`Departs ${Math.abs(dateDiffDays)} day${Math.abs(dateDiffDays) > 1 ? 's' : ''} ${dateDiffDays > 0 ? 'later' : 'earlier'}`);
  }
  if (preferredTime && timeDiffMinutes > 90) {
    alternativeReasons.push(`Alternative departure at ${p.stop.estimatedTime} (${Math.round(timeDiffMinutes / 60)}h diff)`);
  }
  if (detourKm > 0 && detourKm <= maxDetourKm && isAlternative) {
    alternativeReasons.push(`Small detour (+${detourKm.toFixed(1)} km, ~${additionalMinutes} min) along same corridor`);
  }
  if (!isAlternative && (p.idx > 0 || d.idx < stops.length - 1)) {
    alternativeReasons.push(`Smart route-segment match along driver's corridor (${Math.round(overlapRatio * 100)}% overlap)`);
  }

  const fareBreakdown = calculateSegmentFare(ride, p.idx, d.idx, seatsNeeded);

  return {
    isMatch: true,
    isAlternative,
    matchPercentage,
    pickupStopIndex: p.idx,
    dropoffStopIndex: d.idx,
    pickupStop: p.stop,
    dropoffStop: d.stop,
    pickupProximityKm: Number(pEffectiveDist.toFixed(1)),
    dropoffProximityKm: Number(dEffectiveDist.toFixed(1)),
    detourKm,
    additionalMinutes,
    overlapRatio,
    availableSeatsOnSegment: availableSeats,
    fareBreakdown,
    alternativeReasons,
    dateDiffDays,
    timeDiffMinutes,
  };
}
