import { env } from '../config/env.js';

const FUEL_PRICES = {
  petrol: env.DEFAULT_PETROL_PRICE,
  diesel: env.DEFAULT_DIESEL_PRICE,
  cng: 92,
  hybrid: env.DEFAULT_PETROL_PRICE,
  ev: env.DEFAULT_EV_COST_PER_KM,
};

/**
 * Calculate estimated total trip expenses for a ride (used when publishing a ride).
 */
export function calculateRideTripExpenses({
  totalDistanceKm,
  fuelType = 'petrol',
  mileageKmPerLiter = 16,
  fuelPricePerLiter,
  estimatedTollCost = 0,
  otherSharedCost = 0,
  totalSeats = 3,
}) {
  const dist = Math.max(1, Number(totalDistanceKm) || 1);
  const seats = Math.max(1, Number(totalSeats) || 1);
  const toll = Math.max(0, Number(estimatedTollCost) || 0);
  const other = Math.max(0, Number(otherSharedCost) || 0);
  const mileage = Math.max(5, Number(mileageKmPerLiter) || 16);

  let estimatedFuelCost = 0;
  let unitPrice = 0;
  if (fuelType === 'ev') {
    unitPrice = Number(fuelPricePerLiter) || FUEL_PRICES.ev;
    estimatedFuelCost = dist * unitPrice;
  } else {
    unitPrice = Number(fuelPricePerLiter) || FUEL_PRICES[fuelType] || FUEL_PRICES.petrol;
    estimatedFuelCost = (dist / mileage) * unitPrice;
  }

  estimatedFuelCost = Math.round(estimatedFuelCost);
  const totalSharedPool = estimatedFuelCost + toll + other;
  // Shared evenly among driver + passengers (totalSeats + 1) so it stays affordable & true cost-sharing
  const recommendedSeatFare = Math.max(20, Math.round(totalSharedPool / (seats + 1) / 5) * 5);
  const costPerKm = Number((recommendedSeatFare / dist).toFixed(2));

  return {
    totalDistanceKm: Number(dist.toFixed(1)),
    fuelType,
    fuelPricePerLiter: unitPrice,
    mileageKmPerLiter: mileage,
    estimatedFuelCost,
    estimatedTollCost: toll,
    otherSharedCost: other,
    totalSharedPool,
    recommendedSeatFare,
    costPerKm,
    disclaimer:
      'Estimated fuel & toll expenses are calculated from assumed fuel prices and vehicle mileage for transparent cost-sharing. Actual driver contributions may vary slightly.',
  };
}

/**
 * Calculate transparent passenger fare breakdown for any booked route segment.
 */
export function calculateSegmentFare(ride, startIdx, endIdx, seatsBooked = 1) {
  const stops = ride.stops || [];
  const totalDist = Math.max(1, Number(ride.totalDistanceKm) || 1);
  const startStop = stops[startIdx] || { cumulativeDistanceKm: 0 };
  const endStop = stops[endIdx] || { cumulativeDistanceKm: totalDist };
  const rawSegDist = (endStop.cumulativeDistanceKm || 0) - (startStop.cumulativeDistanceKm || 0);
  const segmentDistanceKm = Math.max(1, Number(rawSegDist > 0 ? rawSegDist : totalDist).toFixed(1));
  const segmentRatio = Math.min(1, Number((segmentDistanceKm / totalDist).toFixed(3)));
  const seats = Math.max(1, Number(seatsBooked) || 1);

  const totalSeatsPlusDriver = Math.max(2, (ride.totalSeats || 3) + 1);
  const fuelShareTotal = Math.round(((ride.estimatedFuelCost || 0) / totalSeatsPlusDriver) * segmentRatio);
  const tollShareTotal = Math.round(((ride.estimatedTollCost || 0) / totalSeatsPlusDriver) * segmentRatio);

  const baseFare = Math.max(20, Number(ride.baseFarePerSeat) || 100);
  const rawPerSeat = baseFare * segmentRatio;
  const perSeatFare = Math.max(20, Math.round(rawPerSeat / 5) * 5);
  const totalContribution = perSeatFare * seats;

  // Transparent solo cab/taxi comparison benchmark (~Rs 16/km intercity, ~Rs 22/km daily city + base)
  const cabRatePerKm = ride.category === 'daily' ? 21 : 15;
  const estimatedCabCost = Math.round((45 + segmentDistanceKm * cabRatePerKm) * (seats > 3 ? 1.3 : 1));
  const estimatedSavings = Math.max(0, estimatedCabCost - totalContribution);

  return {
    totalTripDistanceKm: Number(totalDist.toFixed(1)),
    segmentDistanceKm,
    segmentRatio,
    fuelShare: fuelShareTotal * seats,
    tollShare: tollShareTotal * seats,
    perSeatFare,
    seatsBooked: seats,
    totalContribution,
    estimatedCabCost,
    estimatedSavings,
    disclaimer:
      'Transparent cost-sharing contribution based on your route segment. Estimated fuel & toll splits are indicative; actual payment amount is shown as Total Contribution with zero hidden platform fees.',
  };
}
