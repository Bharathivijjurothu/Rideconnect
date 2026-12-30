import User from '../models/User.js';

/**
 * Transparent Reliability Score Formula (0–100)
 * Considers:
 * - Completed rides vs cancelled rides (30%)
 * - On-time arrivals vs late arrivals (25%)
 * - Booking fulfilment rate (20%)
 * - Verified average community rating (25%)
 * - Minus transparent penalties for cancellations and no-shows
 */
export function computeReliabilityScore(stats = {}) {
  const totalRides = Math.max(0, Number(stats.totalRides) || 0);
  const completedRides = Math.max(0, Number(stats.completedRides) || 0);
  const cancelledRides = Math.max(0, Number(stats.cancelledRides) || 0);
  const onTime = Math.max(0, Number(stats.onTimeArrivals) || 0);
  const late = Math.max(0, Number(stats.lateArrivals) || 0);
  const noShows = Math.max(0, Number(stats.noShows) || 0);
  const totalBookings = Math.max(0, Number(stats.totalBookingsMade) || 0);
  const fulfilledBookings = Math.max(0, Number(stats.fulfilledBookings) || 0);
  const avgRating = Number(stats.averageRating) || 0;

  // Use neutral priors for brand-new members so new users start fairly at Trusted
  const completionRate =
    totalRides > 0 ? Math.min(100, (completedRides / Math.max(1, completedRides + cancelledRides)) * 100) : 90;

  const punctualityDenom = onTime + late;
  const punctualityRate = punctualityDenom > 0 ? Math.min(100, (onTime / punctualityDenom) * 100) : 90;

  const fulfilmentRate =
    totalBookings > 0 ? Math.min(100, (fulfilledBookings / totalBookings) * 100) : 90;

  const ratingFactor = avgRating > 0 ? Math.min(100, (avgRating / 5) * 100) : 86;

  const cancellationPenalty = Math.min(18, cancelledRides * 2.5);
  const noShowPenalty = Math.min(25, noShows * 8);

  const raw =
    completionRate * 0.30 +
    punctualityRate * 0.25 +
    fulfilmentRate * 0.20 +
    ratingFactor * 0.25 -
    cancellationPenalty -
    noShowPenalty;

  const score = Math.round(Math.max(10, Math.min(100, raw)));

  let tier = 'Building';
  if (score >= 92) tier = 'Platinum';
  else if (score >= 84) tier = 'Gold';
  else if (score >= 72) tier = 'Trusted';
  else if (score >= 55) tier = 'Building';
  else tier = 'At Risk';

  return {
    score,
    tier,
    breakdown: {
      completionRate: Math.round(completionRate),
      punctualityRate: Math.round(punctualityRate),
      fulfilmentRate: Math.round(fulfilmentRate),
      ratingFactor: Math.round(ratingFactor),
      cancellationPenalty: Number(cancellationPenalty.toFixed(1)),
      noShowPenalty: Number(noShowPenalty.toFixed(1)),
    },
    updatedAt: new Date(),
  };
}

export async function recalculateUserReliability(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  user.reliabilityScore = computeReliabilityScore(user.stats);
  await user.save();
  return user.reliabilityScore;
}
