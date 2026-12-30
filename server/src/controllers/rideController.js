import crypto from 'crypto';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Vehicle from '../models/Vehicle.js';
import Community from '../models/Community.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  buildRouteGeometry,
  lookupLocation,
  suggestLocations,
} from '../services/routeService.js';
import { evaluateRideMatch } from '../services/matchingService.js';
import { calculateRideTripExpenses, calculateSegmentFare } from '../services/fareService.js';
import { buildSegmentAvailabilityReport } from '../services/seatService.js';
import { createNotification, emitToRide } from '../services/notificationService.js';
import { recalculateUserReliability } from '../services/reliabilityService.js';

export const getLocations = asyncHandler(async (req, res) => {
  const q = req.query.q || '';
  const locations = suggestLocations(q, Number(req.query.limit) || 14);
  res.json({ success: true, locations });
});

export const estimateRideCost = asyncHandler(async (req, res) => {
  const {
    origin,
    destination,
    intermediateStops = [],
    departureTime = '08:00',
    category = 'intercity',
    fuelType = 'petrol',
    mileageKmPerLiter = 16,
    fuelPricePerLiter,
    estimatedTollCost = 0,
    otherSharedCost = 0,
    totalSeats = 3,
  } = req.body;

  const resolvedOrigin = lookupLocation(origin);
  const resolvedDest = lookupLocation(destination);
  if (!resolvedOrigin || !resolvedDest) {
    throw new AppError('Please provide valid origin and destination locations.', 400);
  }
  const resolvedStops = (intermediateStops || [])
    .map((s) => {
      const loc = lookupLocation(s);
      return loc ? { ...loc, type: s.type || 'both' } : null;
    })
    .filter(Boolean);

  const geometry = await buildRouteGeometry({
    origin: resolvedOrigin,
    destination: resolvedDest,
    intermediateStops: resolvedStops,
    departureTime,
    category,
  });

  const expenses = calculateRideTripExpenses({
    totalDistanceKm: geometry.totalDistanceKm,
    fuelType,
    mileageKmPerLiter,
    fuelPricePerLiter,
    estimatedTollCost,
    otherSharedCost,
    totalSeats,
  });

  res.json({ success: true, geometry, expenses });
});

export const createRide = asyncHandler(async (req, res) => {
  const {
    origin,
    destination,
    intermediateStops = [],
    departureDate,
    departureTime = '08:00',
    totalSeats = 3,
    vehicleId,
    vehicleDetails = {},
    category = 'intercity',
    estimatedTollCost = 0,
    otherSharedCost = 0,
    baseFarePerSeat,
    preferences = {},
    additionalInstructions = '',
    womenOnly = false,
    communityId = null,
    communityOnly = false,
    recurring = {},
    title = '',
  } = req.body;

  if (!origin || !destination || !departureDate) {
    throw new AppError('Origin, destination, and departure date are required.', 400);
  }

  // Enforce women-only ride publishing authorization strictly on backend
  if (womenOnly) {
    if (req.user.role !== 'admin') {
      if (req.user.gender !== 'female' || !req.user.isGenderVerified) {
        throw new AppError(
          'Only verified female drivers can publish Women-Only rides. Please complete identity verification in your profile.',
          403
        );
      }
    }
  }

  // Enforce private community authorization
  let communityDoc = null;
  if (communityId) {
    communityDoc = await Community.findById(communityId);
    if (!communityDoc) throw new AppError('Selected community not found.', 404);
    const isMember =
      communityDoc.members.some((m) => m.user.toString() === req.user._id.toString()) ||
      communityDoc.creator.toString() === req.user._id.toString() ||
      req.user.role === 'admin';
    if (!isMember) {
      throw new AppError('You must be a member of this community to publish a community ride.', 403);
    }
    if (communityDoc.womenOnly && !womenOnly) {
      throw new AppError('Rides in a women-only community must be marked as Women-Only.', 400);
    }
  }

  const resolvedOrigin = lookupLocation(origin);
  const resolvedDest = lookupLocation(destination);
  if (!resolvedOrigin || !resolvedDest) {
    throw new AppError('Could not resolve coordinates for origin or destination. Pick a suggestion from the list.', 400);
  }

  const resolvedStops = (intermediateStops || [])
    .map((s) => {
      const loc = lookupLocation(s);
      return loc ? { ...loc, type: s.type || 'both' } : null;
    })
    .filter(Boolean);

  // Build ordered route geometry & timings
  const geometry = await buildRouteGeometry({
    origin: resolvedOrigin,
    destination: resolvedDest,
    intermediateStops: resolvedStops,
    departureTime,
    category,
  });

  // Resolve vehicle snapshot
  let vehicleSnapshot = {
    make: vehicleDetails.make || 'Maruti',
    model: vehicleDetails.model || 'Dzire',
    color: vehicleDetails.color || 'Pearl White',
    registrationNumber: String(vehicleDetails.registrationNumber || 'TS09RC1024').toUpperCase(),
    vehicleType: vehicleDetails.vehicleType || 'sedan',
    fuelType: vehicleDetails.fuelType || 'petrol',
    mileageKmPerLiter: Number(vehicleDetails.mileageKmPerLiter) || 17,
    hasAC: vehicleDetails.hasAC !== false,
    imageUrl: vehicleDetails.imageUrl || '',
  };
  let resolvedVehicleId = null;

  if (vehicleId) {
    const v = await Vehicle.findOne({ _id: vehicleId, owner: req.user._id });
    if (v) {
      resolvedVehicleId = v._id;
      vehicleSnapshot = {
        make: v.make,
        model: v.model,
        color: v.color,
        registrationNumber: v.registrationNumber,
        vehicleType: v.vehicleType,
        fuelType: v.fuelType,
        mileageKmPerLiter: v.mileageKmPerLiter,
        hasAC: v.hasAC,
        imageUrl: v.imageUrl,
      };
    }
  }

  const seatCount = Math.max(1, Math.min(6, Number(totalSeats) || 3));
  const expenses = calculateRideTripExpenses({
    totalDistanceKm: geometry.totalDistanceKm,
    fuelType: vehicleSnapshot.fuelType,
    mileageKmPerLiter: vehicleSnapshot.mileageKmPerLiter,
    estimatedTollCost,
    otherSharedCost,
    totalSeats: seatCount,
  });

  const finalBaseFare =
    baseFarePerSeat && Number(baseFarePerSeat) >= 20
      ? Math.round(Number(baseFarePerSeat))
      : expenses.recommendedSeatFare;

  const numLegs = Math.max(1, geometry.stops.length - 1);

  const ride = await Ride.create({
    driver: req.user._id,
    vehicle: resolvedVehicleId,
    vehicleSnapshot,
    title: title || `${resolvedOrigin.name} → ${resolvedDest.name}`,
    category,
    origin: resolvedOrigin,
    destination: resolvedDest,
    stops: geometry.stops,
    routePolyline: geometry.routePolyline,
    routeSource: geometry.routeSource,
    departureDate: new Date(departureDate),
    departureTime,
    estimatedArrivalTime: geometry.estimatedArrivalTime,
    estimatedDurationMinutes: geometry.estimatedDurationMinutes,
    totalSeats: seatCount,
    availableSeats: seatCount,
    segmentOccupancy: new Array(numLegs).fill(0),
    totalDistanceKm: geometry.totalDistanceKm,
    estimatedFuelCost: expenses.estimatedFuelCost,
    fuelPricePerLiter: expenses.fuelPricePerLiter,
    estimatedTollCost: Number(estimatedTollCost) || 0,
    otherSharedCost: Number(otherSharedCost) || 0,
    baseFarePerSeat: finalBaseFare,
    costPerKm: Number((finalBaseFare / geometry.totalDistanceKm).toFixed(2)),
    preferences: {
      luggage: preferences.luggage || 'medium',
      smoking: preferences.smoking || 'no_smoking',
      music: preferences.music || 'soft_only',
      pets: Boolean(preferences.pets),
      instantBook: Boolean(preferences.instantBook),
      maxDetourKm: Number(preferences.maxDetourKm) || 6,
    },
    additionalInstructions,
    womenOnly: Boolean(womenOnly),
    community: communityDoc ? communityDoc._id : null,
    communityOnly: Boolean(communityOnly && communityDoc),
    recurring: {
      isRecurring: Boolean(recurring.isRecurring || category === 'daily'),
      daysOfWeek: Array.isArray(recurring.daysOfWeek) ? recurring.daysOfWeek : [],
      label: recurring.label || '',
    },
    shareToken: crypto.randomBytes(8).toString('hex'),
  });

  if (communityDoc) {
    communityDoc.ridesCount = (communityDoc.ridesCount || 0) + 1;
    await communityDoc.save();
  }

  await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.totalRides': 1 } });

  const populated = await ride.populate('driver', 'fullName avatar isVerifiedDriver isGenderVerified reliabilityScore stats');

  res.status(201).json({
    success: true,
    message: 'Ride published successfully!',
    ride: populated,
    expenses,
  });
});

export const searchRides = asyncHandler(async (req, res) => {
  const {
    origin = '',
    destination = '',
    date = '',
    departureTime = '',
    seats = 1,
    category = '',
    womenOnly = '',
    communityId = '',
    minPrice = '',
    maxPrice = '',
    minRating = '',
    verifiedOnly = '',
    vehicleType = '',
    hasAC = '',
    luggage = '',
    maxDetour = 25,
    sortBy = 'best_match',
    includeAlternatives = 'true',
  } = req.query;

  const seatsNeeded = Math.max(1, Number(seats) || 1);
  const query = { status: 'scheduled' };

  if (category === 'daily' || category === 'intercity') {
    query.category = category;
  }

  if (womenOnly === 'true') {
    query.womenOnly = true;
  } else if (womenOnly === 'false') {
    query.womenOnly = false;
  }

  if (communityId) {
    query.community = communityId;
  }

  if (vehicleType) {
    query['vehicleSnapshot.vehicleType'] = vehicleType;
  }

  if (hasAC === 'true') {
    query['vehicleSnapshot.hasAC'] = true;
  } else if (hasAC === 'false') {
    query['vehicleSnapshot.hasAC'] = false;
  }

  if (luggage) {
    query['preferences.luggage'] = luggage;
  }

  // Date window: widen by ±2 days so smart alternatives can suggest nearby times/dates
  let requestedDateObj = null;
  if (date) {
    requestedDateObj = new Date(date);
    if (!Number.isNaN(requestedDateObj.getTime())) {
      const startWin = new Date(requestedDateObj);
      startWin.setDate(startWin.getDate() - 1);
      startWin.setHours(0, 0, 0, 0);
      const endWin = new Date(requestedDateObj);
      endWin.setDate(endWin.getDate() + 3);
      endWin.setHours(23, 59, 59, 999);
      query.departureDate = { $gte: startWin, $lte: endWin };
    }
  } else {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    query.departureDate = { $gte: today };
  }

  const candidateRides = await Ride.find(query)
    .populate('driver', 'fullName avatar isVerifiedDriver isGenderVerified reliabilityScore stats city organization travelPreferences gender')
    .populate('community', 'name slug visibility womenOnly members admins creator category')
    .sort({ departureDate: 1 })
    .limit(120);

  // Determine user's accessible private communities
  const userId = req.user?._id?.toString();
  const isAdmin = req.user?.role === 'admin';
  const canViewWomenOnly = Boolean(
    isAdmin || (req.user && req.user.gender === 'female' && req.user.isGenderVerified)
  );

  // Fetch all active bookings for candidate rides in one query
  const rideIds = candidateRides.map((r) => r._id);
  const activeBookings = await Booking.find({
    ride: { $in: rideIds },
    status: { $in: ['confirmed', 'completed'] },
  }).select('ride segmentStartIndex segmentEndIndex seatsBooked status');

  const bookingsByRide = new Map();
  for (const b of activeBookings) {
    const key = b.ride.toString();
    if (!bookingsByRide.has(key)) bookingsByRide.set(key, []);
    bookingsByRide.get(key).push(b);
  }

  const originLoc = origin ? lookupLocation(origin) : null;
  const destLoc = destination ? lookupLocation(destination) : null;

  const exactMatches = [];
  const alternatives = [];

  for (const ride of candidateRides) {
    // Enforce private community authorization
    if (ride.communityOnly && ride.community) {
      if (!userId && !isAdmin) continue;
      const isMember =
        isAdmin ||
        ride.community.members?.some((m) => m.user.toString() === userId) ||
        ride.community.creator?.toString() === userId;
      if (!isMember) continue;
    }

    // Verified driver filter
    if (verifiedOnly === 'true' && !ride.driver?.isVerifiedDriver) continue;
    if (minRating && (ride.driver?.stats?.averageRating || 0) < Number(minRating)) continue;

    // Evaluate intelligent route-segment match
    const match = evaluateRideMatch(ride, bookingsByRide.get(ride._id.toString()) || [], {
      originLoc,
      destLoc,
      originText: origin,
      destText: destination,
      seatsNeeded,
      preferredTime: departureTime,
      maxDetourKm: Number(maxDetour) || 25,
      requestedDate: requestedDateObj,
    });

    if (!match || !match.isMatch) continue;

    const price = match.fareBreakdown.perSeatFare;
    if (minPrice && price < Number(minPrice)) continue;
    if (maxPrice && price > Number(maxPrice)) continue;

    // Mask private details on women-only rides if viewer isn't eligible yet (still allow preview if browsing women-only section)
    const rideObj = ride.toObject();
    if (rideObj.community) {
      rideObj.community = {
        _id: ride.community._id,
        name: ride.community.name,
        slug: ride.community.slug,
        category: ride.community.category,
        womenOnly: ride.community.womenOnly,
      };
    }

    const enriched = {
      ...rideObj,
      match,
      viewerWomenEligible: canViewWomenOnly,
    };

    if (!match.isAlternative) {
      exactMatches.push(enriched);
    } else if (includeAlternatives !== 'false') {
      alternatives.push(enriched);
    }
  }

  // Sort results
  const sorter = (a, b) => {
    switch (sortBy) {
      case 'lowest_price':
        return a.match.fareBreakdown.perSeatFare - b.match.fareBreakdown.perSeatFare;
      case 'earliest_departure': {
        const dtA = new Date(a.departureDate).getTime() + (a.match.pickupStop?.estimatedMinutesFromStart || 0) * 60000;
        const dtB = new Date(b.departureDate).getTime() + (b.match.pickupStop?.estimatedMinutesFromStart || 0) * 60000;
        return dtA - dtB;
      }
      case 'highest_rated':
        return (b.driver?.stats?.averageRating || 0) - (a.driver?.stats?.averageRating || 0);
      case 'shortest_detour':
        return a.match.additionalMinutes - b.match.additionalMinutes;
      case 'best_match':
      default:
        return b.match.matchPercentage - a.match.matchPercentage;
    }
  };

  exactMatches.sort(sorter);
  alternatives.sort(sorter);

  res.json({
    success: true,
    totalExact: exactMatches.length,
    totalAlternatives: alternatives.length,
    rides: exactMatches,
    alternatives: alternatives.slice(0, 8),
    searchMeta: {
      originResolved: originLoc,
      destResolved: destLoc,
      seatsNeeded,
      viewerWomenEligible: canViewWomenOnly,
    },
  });
});

export const getPopularRoutes = asyncHandler(async (_req, res) => {
  const routes = [
    {
      origin: 'Hyderabad',
      destination: 'Vijayawada',
      distanceKm: 274,
      avgFare: 420,
      avgDuration: '4h 40m',
      category: 'intercity',
      corridor: 'NH-65 via Suryapet & Nandigama',
    },
    {
      origin: 'Hyderabad',
      destination: 'Visakhapatnam',
      distanceKm: 618,
      avgFare: 880,
      avgDuration: '10h 30m',
      category: 'intercity',
      corridor: 'NH-65 & NH-16 via Vijayawada',
    },
    {
      origin: 'Hyderabad',
      destination: 'Bengaluru',
      distanceKm: 569,
      avgFare: 790,
      avgDuration: '9h 15m',
      category: 'intercity',
      corridor: 'NH-44 via Kurnool & Anantapur',
    },
    {
      origin: 'Miyapur',
      destination: 'Gachibowli',
      distanceKm: 14,
      avgFare: 55,
      avgDuration: '32m',
      category: 'daily',
      corridor: 'via Hafeezpet & Kondapur IT Corridor',
    },
    {
      origin: 'LB Nagar',
      destination: 'Hitech City',
      distanceKm: 24,
      avgFare: 80,
      avgDuration: '52m',
      category: 'daily',
      corridor: 'via Ameerpet & Madhapur',
    },
    {
      origin: 'Hyderabad',
      destination: 'Warangal',
      distanceKm: 148,
      avgFare: 260,
      avgDuration: '2h 55m',
      category: 'intercity',
      corridor: 'NH-163 via Bhongir & Jangaon',
    },
  ];
  res.json({ success: true, routes });
});

export const getRideById = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id)
    .populate('driver', 'fullName avatar bio city occupation organization isVerifiedDriver isGenderVerified isEmailVerified isPhoneVerified reliabilityScore stats travelPreferences createdAt')
    .populate('community', 'name slug category city visibility womenOnly members creator');

  if (!ride) throw new AppError('Ride not found.', 404);

  const userId = req.user?._id?.toString();
  const isAdmin = req.user?.role === 'admin';
  const isDriver = userId && ride.driver._id.toString() === userId;

  // Enforce private community ride authorization
  if (ride.communityOnly && ride.community) {
    const isMember =
      isAdmin ||
      isDriver ||
      (userId && ride.community.members?.some((m) => m.user.toString() === userId)) ||
      (userId && ride.community.creator?.toString() === userId);
    if (!isMember) {
      throw new AppError('This ride is exclusive to members of a private community.', 403);
    }
  }

  const activeBookings = await Booking.find({
    ride: ride._id,
    status: { $in: ['confirmed', 'completed'] },
  }).populate('passenger', 'fullName avatar isGenderVerified reliabilityScore stats');

  const availability = buildSegmentAvailabilityReport(ride, activeBookings);

  // Determine segment fare preview if start/end query params provided
  const startIdx = req.query.startIdx !== undefined ? Number(req.query.startIdx) : 0;
  const endIdx = req.query.endIdx !== undefined ? Number(req.query.endIdx) : Math.max(1, ride.stops.length - 1);
  const seatsParam = Math.max(1, Number(req.query.seats) || 1);
  const fareBreakdown = calculateSegmentFare(ride, startIdx, endIdx, seatsParam);

  // Viewer's own booking if any
  let myBooking = null;
  if (userId) {
    myBooking = await Booking.findOne({
      ride: ride._id,
      passenger: userId,
      status: { $in: ['pending', 'confirmed', 'completed'] },
    });
  }

  // Confirmed passengers visible only to driver, admin, or confirmed co-passengers
  const canSeeManifest = isDriver || isAdmin || Boolean(myBooking && ['confirmed', 'completed'].includes(myBooking.status));
  const passengerManifest = canSeeManifest
    ? activeBookings.map((b) => ({
        _id: b._id,
        passenger: b.passenger,
        pickupStop: b.pickupStop,
        dropoffStop: b.dropoffStop,
        seatsBooked: b.seatsBooked,
        status: b.status,
        paymentStatus: b.paymentStatus,
        arrivalStatus: b.arrivalStatus,
      }))
    : [];

  const rideObj = ride.toObject();
  if (rideObj.community) {
    rideObj.community = {
      _id: ride.community._id,
      name: ride.community.name,
      slug: ride.community.slug,
      category: ride.community.category,
      womenOnly: ride.community.womenOnly,
    };
  }

  res.json({
    success: true,
    ride: rideObj,
    availability,
    fareBreakdown,
    myBooking,
    passengerManifest,
    permissions: {
      isDriver,
      isAdmin,
      canBookWomenOnly: Boolean(isAdmin || (req.user && req.user.gender === 'female' && req.user.isGenderVerified)),
    },
  });
});

export const getMyPublishedRides = asyncHandler(async (req, res) => {
  const rides = await Ride.find({ driver: req.user._id })
    .populate('community', 'name slug womenOnly')
    .sort({ departureDate: -1 });

  const rideIds = rides.map((r) => r._id);
  const bookings = await Booking.find({ ride: { $in: rideIds } })
    .populate('passenger', 'fullName avatar phone reliabilityScore isGenderVerified stats')
    .sort({ createdAt: -1 });

  const byRide = new Map();
  for (const b of bookings) {
    const key = b.ride.toString();
    if (!byRide.has(key)) byRide.set(key, []);
    byRide.get(key).push(b);
  }

  const enriched = rides.map((r) => ({
    ...r.toObject(),
    bookings: byRide.get(r._id.toString()) || [],
  }));

  res.json({ success: true, rides: enriched });
});

export const updateRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
  if (!ride) throw new AppError('Ride not found or unauthorized.', 404);
  if (ride.status !== 'scheduled') {
    throw new AppError('Only scheduled rides can be edited.', 400);
  }

  const editable = ['departureTime', 'baseFarePerSeat', 'additionalInstructions', 'preferences', 'estimatedTollCost', 'title'];
  for (const f of editable) {
    if (req.body[f] !== undefined) ride[f] = req.body[f];
  }
  await ride.save();
  emitToRide(ride._id, 'ride:updated', { rideId: ride._id, status: ride.status });
  res.json({ success: true, message: 'Ride updated.', ride });
});

export const cancelRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw new AppError('Ride not found.', 404);
  if (ride.driver.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('Unauthorized to cancel this ride.', 403);
  }
  if (ride.status === 'completed' || ride.status === 'cancelled') {
    throw new AppError(`Ride is already ${ride.status}.`, 400);
  }

  ride.status = 'cancelled';
  ride.cancelledAt = new Date();
  ride.cancellationReason = req.body.reason || 'Driver cancelled the ride.';
  await ride.save();

  const affected = await Booking.find({
    ride: ride._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  for (const b of affected) {
    b.status = 'cancelled';
    b.cancelledAt = new Date();
    b.cancelledBy = 'driver';
    b.cancellationReason = ride.cancellationReason;
    if (b.paymentStatus === 'paid') b.paymentStatus = 'refunded';
    await b.save();

    await createNotification({
      user: b.passenger,
      type: 'ride_cancelled',
      title: 'Ride Cancelled',
      message: `${ride.origin.name} → ${ride.destination.name} was cancelled by the driver.`,
      link: '/my-rides',
    });
  }

  await User.findByIdAndUpdate(ride.driver, { $inc: { 'stats.cancelledRides': 1 } });
  await recalculateUserReliability(ride.driver);

  emitToRide(ride._id, 'ride:status', { rideId: ride._id, status: 'cancelled' });
  res.json({ success: true, message: 'Ride cancelled and passengers notified.', ride });
});

export const startRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
  if (!ride) throw new AppError('Ride not found or unauthorized.', 404);
  if (ride.status !== 'scheduled') throw new AppError('Only scheduled rides can be started.', 400);

  ride.status = 'in_progress';
  ride.startedAt = new Date();
  ride.liveLocation = {
    lat: ride.origin.lat,
    lng: ride.origin.lng,
    heading: 0,
    updatedAt: new Date(),
    isSharing: true,
  };
  await ride.save();

  const confirmed = await Booking.find({ ride: ride._id, status: 'confirmed' });
  for (const b of confirmed) {
    await createNotification({
      user: b.passenger,
      type: 'ride_started',
      title: 'Your ride has started!',
      message: `Driver started ${ride.origin.name} → ${ride.destination.name}. Track live location & SOS anytime.`,
      link: `/rides/${ride._id}`,
    });
  }

  emitToRide(ride._id, 'ride:status', { rideId: ride._id, status: 'in_progress', liveLocation: ride.liveLocation });
  res.json({ success: true, message: 'Trip started! Live tracking & SOS are active.', ride });
});

export const completeRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
  if (!ride) throw new AppError('Ride not found or unauthorized.', 404);
  if (!['scheduled', 'in_progress'].includes(ride.status)) {
    throw new AppError('Ride cannot be completed in its current state.', 400);
  }

  ride.status = 'completed';
  ride.completedAt = new Date();
  ride.liveLocation = { ...(ride.liveLocation || {}), isSharing: false };
  await ride.save();

  const confirmed = await Booking.find({ ride: ride._id, status: 'confirmed' });
  const driverCo2 = Number((ride.totalDistanceKm * 0.145 * Math.max(1, confirmed.length)).toFixed(1));

  await User.findByIdAndUpdate(ride.driver, {
    $inc: {
      'stats.completedRides': 1,
      'stats.asDriverCompleted': 1,
      'stats.onTimeArrivals': 1,
      'stats.distanceSharedKm': Math.round(ride.totalDistanceKm),
      'stats.co2SavedKg': driverCo2,
    },
  });
  await recalculateUserReliability(ride.driver);

  for (const b of confirmed) {
    b.status = 'completed';
    b.arrivalStatus = 'on_time';
    await b.save();

    await User.findByIdAndUpdate(b.passenger, {
      $inc: {
        'stats.totalRides': 1,
        'stats.completedRides': 1,
        'stats.asPassengerCompleted': 1,
        'stats.fulfilledBookings': 1,
        'stats.onTimeArrivals': 1,
        'stats.distanceSharedKm': Math.round(b.segmentDistanceKm || ride.totalDistanceKm),
        'stats.moneySavedInr': Math.round(b.fareBreakdown?.estimatedSavings || 0),
        'stats.co2SavedKg': Number(((b.segmentDistanceKm || ride.totalDistanceKm) * 0.145).toFixed(1)),
      },
    });
    await recalculateUserReliability(b.passenger);

    await createNotification({
      user: b.passenger,
      type: 'ride_completed',
      title: 'Trip completed — Rate your ride!',
      message: `Hope you had a great trip on ${ride.origin.name} → ${ride.destination.name}. Leave a review!`,
      link: `/rides/${ride._id}`,
    });
  }

  emitToRide(ride._id, 'ride:status', { rideId: ride._id, status: 'completed' });
  res.json({ success: true, message: 'Trip completed! Reliability scores & environmental impact updated.', ride });
});

export const getSharedTripByToken = asyncHandler(async (req, res) => {
  const token = req.params.token;
  const booking = await Booking.findOne({ shareToken: token })
    .populate({
      path: 'ride',
      select: 'origin destination stops departureDate departureTime status liveLocation vehicleSnapshot womenOnly routePolyline',
      populate: { path: 'driver', select: 'fullName avatar isVerifiedDriver reliabilityScore' },
    })
    .populate('passenger', 'fullName avatar');

  if (booking) {
    return res.json({ success: true, type: 'booking', shared: booking });
  }

  const ride = await Ride.findOne({ shareToken: token })
    .select('origin destination stops departureDate departureTime status liveLocation vehicleSnapshot womenOnly routePolyline')
    .populate('driver', 'fullName avatar isVerifiedDriver reliabilityScore');

  if (!ride) throw new AppError('Shared trip link is invalid or expired.', 404);
  res.json({ success: true, type: 'ride', shared: ride });
});
