import crypto from 'crypto';
import Booking from '../models/Booking.js';
import Ride from '../models/Ride.js';
import Community from '../models/Community.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { calculateSegmentFare } from '../services/fareService.js';
import {
  computeSegmentOccupancy,
  getAvailableSeatsForSegment,
  reserveSegmentSafely,
  syncRideSeatCache,
} from '../services/seatService.js';
import { createNotification, emitToRide } from '../services/notificationService.js';
import { recalculateUserReliability } from '../services/reliabilityService.js';

export const createBooking = asyncHandler(async (req, res) => {
  const {
    rideId,
    segmentStartIndex = 0,
    segmentEndIndex,
    seatsBooked = 1,
    passengerNote = '',
    luggageCount = 1,
  } = req.body;

  const ride = await Ride.findById(rideId).populate('driver', 'fullName email');
  if (!ride) throw new AppError('Ride not found.', 404);
  if (ride.status !== 'scheduled') {
    throw new AppError('This ride is no longer accepting bookings.', 400);
  }
  if (ride.driver._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot book your own ride.', 400);
  }

  // Backend authorization check for Women-Only rides
  if (ride.womenOnly && req.user.role !== 'admin') {
    if (req.user.gender !== 'female' || !req.user.isGenderVerified) {
      throw new AppError(
        'Women-only rides are strictly reserved for verified female members. Complete verification in your profile.',
        403
      );
    }
  }

  // Backend authorization check for private community rides
  if (ride.communityOnly && ride.community && req.user.role !== 'admin') {
    const community = await Community.findById(ride.community);
    const isMember =
      community?.members.some((m) => m.user.toString() === req.user._id.toString()) ||
      community?.creator.toString() === req.user._id.toString();
    if (!isMember) {
      throw new AppError('This ride is restricted to members of a trusted community.', 403);
    }
  }

  // Prevent duplicate active bookings for same ride by same passenger
  const dup = await Booking.findOne({
    ride: ride._id,
    passenger: req.user._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (dup) {
    throw new AppError('You already have an active booking request for this ride.', 409);
  }

  const startIdx = Math.max(0, Number(segmentStartIndex) || 0);
  const endIdx =
    segmentEndIndex !== undefined
      ? Math.min(ride.stops.length - 1, Number(segmentEndIndex))
      : ride.stops.length - 1;
  const seats = Math.max(1, Math.min(6, Number(seatsBooked) || 1));

  if (startIdx >= endIdx) {
    throw new AppError('Pickup stop must come before drop-off stop along the route.', 400);
  }

  const fareBreakdown = calculateSegmentFare(ride, startIdx, endIdx, seats);
  const isInstant = Boolean(ride.preferences?.instantBook);

  // If instantBook, atomically reserve segment seats now
  if (isInstant) {
    const reserved = await reserveSegmentSafely(ride._id, startIdx, endIdx, seats);
    if (!reserved.ok) throw new AppError(reserved.reason, 409);
  } else {
    // Soft check availability for booking request
    const active = await Booking.find({
      ride: ride._id,
      status: { $in: ['confirmed', 'completed'] },
    }).select('segmentStartIndex segmentEndIndex seatsBooked status');
    const occ = computeSegmentOccupancy(ride, active);
    const avail = getAvailableSeatsForSegment(ride, occ, startIdx, endIdx);
    if (avail < seats) {
      throw new AppError(`Only ${avail} seat(s) available on the selected route segment.`, 409);
    }
  }

  const pickupStop = ride.stops[startIdx];
  const dropoffStop = ride.stops[endIdx];

  const booking = await Booking.create({
    ride: ride._id,
    passenger: req.user._id,
    driver: ride.driver._id,
    segmentStartIndex: startIdx,
    segmentEndIndex: endIdx,
    pickupStop: {
      name: pickupStop.name,
      city: pickupStop.city,
      lat: pickupStop.lat,
      lng: pickupStop.lng,
      estimatedTime: pickupStop.estimatedTime,
      order: pickupStop.order,
    },
    dropoffStop: {
      name: dropoffStop.name,
      city: dropoffStop.city,
      lat: dropoffStop.lat,
      lng: dropoffStop.lng,
      estimatedTime: dropoffStop.estimatedTime,
      order: dropoffStop.order,
    },
    seatsBooked: seats,
    segmentDistanceKm: fareBreakdown.segmentDistanceKm,
    totalAmount: fareBreakdown.totalContribution,
    fareBreakdown,
    passengerNote,
    luggageCount: Number(luggageCount) || 0,
    status: isInstant ? 'confirmed' : 'pending',
    respondedAt: isInstant ? new Date() : undefined,
    shareToken: crypto.randomBytes(8).toString('hex'),
  });

  await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.totalBookingsMade': 1 } });

  await createNotification({
    user: ride.driver._id,
    type: isInstant ? 'booking_confirmed' : 'booking_request',
    title: isInstant ? 'New Instant Booking Confirmed!' : 'New Ride Booking Request',
    message: `${req.user.fullName} requested ${seats} seat(s) from ${pickupStop.name} → ${dropoffStop.name}.`,
    link: '/my-rides',
    meta: { rideId: ride._id, bookingId: booking._id },
  });

  emitToRide(ride._id, 'booking:updated', { rideId: ride._id, bookingId: booking._id, status: booking.status });

  const populated = await booking.populate([
    { path: 'ride', select: 'origin destination departureDate departureTime womenOnly category' },
    { path: 'driver', select: 'fullName avatar isVerifiedDriver reliabilityScore' },
  ]);

  res.status(201).json({
    success: true,
    message: isInstant
      ? 'Booking confirmed instantly! You can now complete payment and chat with the driver.'
      : 'Booking request sent! The driver will respond shortly.',
    booking: populated,
  });
});

export const respondToBooking = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'confirm' | 'reject'
  if (!['confirm', 'reject'].includes(action)) {
    throw new AppError('Action must be confirm or reject.', 400);
  }

  const booking = await Booking.findById(req.params.id).populate('ride');
  if (!booking) throw new AppError('Booking not found.', 404);
  if (booking.driver.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('Only the ride driver can respond to this booking.', 403);
  }
  if (booking.status !== 'pending') {
    throw new AppError(`Booking is already ${booking.status}.`, 400);
  }

  if (action === 'confirm') {
    const reserved = await reserveSegmentSafely(
      booking.ride._id,
      booking.segmentStartIndex,
      booking.segmentEndIndex,
      booking.seatsBooked
    );
    if (!reserved.ok) {
      throw new AppError(reserved.reason, 409);
    }
    booking.status = 'confirmed';
    booking.respondedAt = new Date();
    await booking.save();

    await createNotification({
      user: booking.passenger,
      type: 'booking_confirmed',
      title: 'Booking Confirmed!',
      message: `Your seats on ${booking.pickupStop.name} → ${booking.dropoffStop.name} are confirmed. Proceed to payment.`,
      link: '/my-rides',
      meta: { bookingId: booking._id, rideId: booking.ride._id },
    });
  } else {
    booking.status = 'rejected';
    booking.respondedAt = new Date();
    await booking.save();

    await createNotification({
      user: booking.passenger,
      type: 'booking_rejected',
      title: 'Booking Declined',
      message: `The driver could not accommodate your request for ${booking.pickupStop.name} → ${booking.dropoffStop.name}.`,
      link: '/find-rides',
    });
  }

  emitToRide(booking.ride._id, 'booking:updated', {
    rideId: booking.ride._id,
    bookingId: booking._id,
    status: booking.status,
  });

  res.json({
    success: true,
    message: action === 'confirm' ? 'Passenger booking confirmed!' : 'Booking request declined.',
    booking,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isPassenger = booking.passenger.toString() === req.user._id.toString();
  const isDriver = booking.driver.toString() === req.user._id.toString();
  if (!isPassenger && !isDriver && req.user.role !== 'admin') {
    throw new AppError('Unauthorized to cancel this booking.', 403);
  }
  if (['cancelled', 'completed', 'rejected'].includes(booking.status)) {
    throw new AppError(`Booking is already ${booking.status}.`, 400);
  }

  const wasConfirmed = booking.status === 'confirmed';
  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancelledBy = isPassenger ? 'passenger' : isDriver ? 'driver' : 'admin';
  booking.cancellationReason = req.body.reason || 'Cancelled by user';
  if (booking.paymentStatus === 'paid') booking.paymentStatus = 'refunded';
  await booking.save();

  if (wasConfirmed) {
    await syncRideSeatCache(booking.ride);
  }

  if (isPassenger && wasConfirmed) {
    await User.findByIdAndUpdate(booking.passenger, { $inc: { 'stats.cancelledRides': 1 } });
    await recalculateUserReliability(booking.passenger);
  }

  const notifyUser = isPassenger ? booking.driver : booking.passenger;
  await createNotification({
    user: notifyUser,
    type: 'booking_cancelled',
    title: 'Booking Cancelled',
    message: `${req.user.fullName} cancelled the booking for ${booking.pickupStop.name} → ${booking.dropoffStop.name}.`,
    link: '/my-rides',
  });

  emitToRide(booking.ride, 'booking:updated', { rideId: booking.ride, bookingId: booking._id, status: 'cancelled' });
  res.json({ success: true, message: 'Booking cancelled and segment seats released.', booking });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ passenger: req.user._id })
    .populate({
      path: 'ride',
      populate: { path: 'driver', select: 'fullName avatar phone isVerifiedDriver isGenderVerified reliabilityScore stats' },
    })
    .sort({ createdAt: -1 });

  res.json({ success: true, bookings });
});
