import Booking from '../models/Booking.js';
import Ride from '../models/Ride.js';

/**
 * Compute occupied seats for every atomic leg [i, i+1] along a ride's stop sequence.
 * A booking from segmentStartIndex to segmentEndIndex occupies legs i where:
 *   segmentStartIndex <= i < segmentEndIndex
 */
export function computeSegmentOccupancy(ride, activeBookings = []) {
  const numLegs = Math.max(1, (ride.stops?.length || 2) - 1);
  const occupancy = new Array(numLegs).fill(0);

  for (const booking of activeBookings) {
    if (!['confirmed', 'completed'].includes(booking.status)) continue;
    const start = Math.max(0, Number(booking.segmentStartIndex) || 0);
    const end = Math.min(numLegs, Number(booking.segmentEndIndex) || numLegs);
    const seats = Number(booking.seatsBooked) || 1;
    for (let i = start; i < end; i++) {
      occupancy[i] += seats;
    }
  }
  return occupancy;
}

export function getAvailableSeatsForSegment(ride, occupancy, startIdx, endIdx) {
  const numLegs = Math.max(1, occupancy.length);
  const start = Math.max(0, startIdx);
  const end = Math.min(numLegs, endIdx);
  if (start >= end) return 0;

  let maxOccupied = 0;
  for (let i = start; i < end; i++) {
    if (occupancy[i] > maxOccupied) maxOccupied = occupancy[i];
  }
  return Math.max(0, (ride.totalSeats || 0) - maxOccupied);
}

export function buildSegmentAvailabilityReport(ride, activeBookings = []) {
  const stops = ride.stops || [];
  const occupancy = computeSegmentOccupancy(ride, activeBookings);
  const legs = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const occupied = occupancy[i] || 0;
    legs.push({
      legIndex: i,
      from: stops[i].name,
      to: stops[i + 1].name,
      distanceKm: Number(((stops[i + 1].cumulativeDistanceKm || 0) - (stops[i].cumulativeDistanceKm || 0)).toFixed(1)),
      occupiedSeats: occupied,
      availableSeats: Math.max(0, ride.totalSeats - occupied),
      totalSeats: ride.totalSeats,
    });
  }
  const minAvailable = legs.length ? Math.min(...legs.map((l) => l.availableSeats)) : ride.totalSeats;
  const maxAvailable = legs.length ? Math.max(...legs.map((l) => l.availableSeats)) : ride.totalSeats;
  return { occupancy, legs, minAvailable, maxAvailable };
}

/**
 * Recompute and persist cached segmentOccupancy & availableSeats on a Ride document.
 */
export async function syncRideSeatCache(rideId) {
  const ride = await Ride.findById(rideId);
  if (!ride) return null;
  const activeBookings = await Booking.find({
    ride: rideId,
    status: { $in: ['confirmed', 'completed'] },
  }).select('segmentStartIndex segmentEndIndex seatsBooked status');

  const report = buildSegmentAvailabilityReport(ride, activeBookings);
  ride.segmentOccupancy = report.occupancy;
  ride.availableSeats = report.maxAvailable;
  ride.version = (ride.version || 0) + 1;
  await ride.save();
  return report;
}

/**
 * Verify concurrency-safe seat availability before confirming a booking.
 * Uses optimistic version check on Ride to prevent simultaneous overbooking.
 */
export async function reserveSegmentSafely(rideId, startIdx, endIdx, seatsRequested) {
  const MAX_RETRIES = 4;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const ride = await Ride.findById(rideId);
    if (!ride) return { ok: false, reason: 'Ride not found.' };

    const stopsLen = ride.stops?.length || 2;
    if (startIdx < 0 || endIdx >= stopsLen || startIdx >= endIdx) {
      return { ok: false, reason: 'Invalid route segment selected.' };
    }

    const activeBookings = await Booking.find({
      ride: rideId,
      status: { $in: ['confirmed', 'completed'] },
    }).select('segmentStartIndex segmentEndIndex seatsBooked status');

    const occupancy = computeSegmentOccupancy(ride, activeBookings);
    const available = getAvailableSeatsForSegment(ride, occupancy, startIdx, endIdx);
    if (available < seatsRequested) {
      return {
        ok: false,
        reason: `Only ${available} seat(s) available on this route segment. Please choose fewer seats or another stop.`,
        available,
      };
    }

    // Reserve optimistic version lock atomically
    const newOccupancy = [...occupancy];
    for (let i = startIdx; i < endIdx; i++) {
      newOccupancy[i] += seatsRequested;
    }
    const maxAvail = Math.max(...newOccupancy.map((o) => Math.max(0, ride.totalSeats - o)));

    const updated = await Ride.findOneAndUpdate(
      { _id: rideId, version: ride.version || 0 },
      {
        $set: { segmentOccupancy: newOccupancy, availableSeats: maxAvail },
        $inc: { version: 1 },
      },
      { new: true }
    );

    if (updated) {
      return { ok: true, ride: updated, occupancy: newOccupancy, availableAfter: available - seatsRequested };
    }
  }
  return { ok: false, reason: 'High booking activity on this ride right now. Please try again.' };
}
