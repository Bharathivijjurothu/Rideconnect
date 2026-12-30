import crypto from 'crypto';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Vehicle from '../models/Vehicle.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Community from '../models/Community.js';
import Review from '../models/Review.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import { buildRouteGeometry, lookupLocation } from '../services/routeService.js';
import { calculateRideTripExpenses, calculateSegmentFare } from '../services/fareService.js';
import { computeReliabilityScore } from '../services/reliabilityService.js';
import { syncRideSeatCache } from '../services/seatService.js';

function futureDate(daysFromToday) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return d;
}

async function seed() {
  await connectDB();
  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Vehicle.deleteMany({}),
    Ride.deleteMany({}),
    Booking.deleteMany({}),
    Community.deleteMany({}),
    Review.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log('[Seed] Creating demo users...');
  const ananyaStats = {
    totalRides: 42,
    completedRides: 40,
    cancelledRides: 1,
    asDriverCompleted: 31,
    asPassengerCompleted: 9,
    onTimeArrivals: 39,
    lateArrivals: 1,
    noShows: 0,
    totalBookingsMade: 10,
    fulfilledBookings: 10,
    co2SavedKg: 486,
    distanceSharedKm: 3350,
    moneySavedInr: 14200,
    averageRating: 4.9,
    totalReviews: 28,
  };
  const vikramStats = {
    totalRides: 58,
    completedRides: 55,
    cancelledRides: 2,
    asDriverCompleted: 47,
    asPassengerCompleted: 8,
    onTimeArrivals: 52,
    lateArrivals: 3,
    noShows: 0,
    totalBookingsMade: 9,
    fulfilledBookings: 8,
    co2SavedKg: 720,
    distanceSharedKm: 4960,
    moneySavedInr: 19400,
    averageRating: 4.8,
    totalReviews: 39,
  };
  const priyaStats = {
    totalRides: 26,
    completedRides: 25,
    cancelledRides: 1,
    asDriverCompleted: 14,
    asPassengerCompleted: 11,
    onTimeArrivals: 24,
    lateArrivals: 1,
    noShows: 0,
    totalBookingsMade: 12,
    fulfilledBookings: 11,
    co2SavedKg: 215,
    distanceSharedKm: 1480,
    moneySavedInr: 8650,
    averageRating: 4.85,
    totalReviews: 17,
  };
  const rohanStats = {
    totalRides: 14,
    completedRides: 13,
    cancelledRides: 1,
    asDriverCompleted: 2,
    asPassengerCompleted: 11,
    onTimeArrivals: 12,
    lateArrivals: 1,
    noShows: 0,
    totalBookingsMade: 12,
    fulfilledBookings: 11,
    co2SavedKg: 98,
    distanceSharedKm: 675,
    moneySavedInr: 5400,
    averageRating: 4.65,
    totalReviews: 8,
  };

  const [admin, ananya, vikram, priya, rohan, sneha] = await User.create([
    {
      fullName: 'Rideconnect Admin',
      email: 'admin@rideconnect.in',
      phone: '+91 90000 00001',
      password: 'Password@123',
      role: 'admin',
      gender: 'female',
      city: 'Hyderabad',
      occupation: 'Trust & Safety Lead',
      organization: 'Rideconnect HQ',
      isEmailVerified: true,
      isPhoneVerified: true,
      isGenderVerified: true,
      genderVerificationStatus: 'verified',
      isVerifiedDriver: true,
      driverVerificationStatus: 'verified',
      bio: 'Keeping every shared journey safe, transparent, and community-first.',
    },
    {
      fullName: 'Ananya Reddy',
      email: 'ananya@rideconnect.in',
      phone: '+91 98480 11223',
      password: 'Password@123',
      role: 'driver',
      gender: 'female',
      city: 'Hyderabad',
      occupation: 'Product Manager',
      organization: 'HITEC Cloud Labs',
      isEmailVerified: true,
      isPhoneVerified: true,
      isGenderVerified: true,
      genderVerificationStatus: 'verified',
      isVerifiedDriver: true,
      driverVerificationStatus: 'verified',
      bio: 'Frequent Hyderabad ↔ Vijayawada driver & weekday Financial District commuter. Soft playlists, punctual pickups.',
      travelPreferences: {
        music: 'soft_only',
        smoking: 'no_smoking',
        pets: 'no_pets',
        conversation: 'balanced',
        acPreference: 'ac_preferred',
        luggage: 'medium',
      },
      emergencyContacts: [{ name: 'Lakshmi Reddy', phone: '+91 98480 99881', relation: 'Mother' }],
      stats: ananyaStats,
      reliabilityScore: computeReliabilityScore(ananyaStats),
    },
    {
      fullName: 'Vikram Rao',
      email: 'vikram@rideconnect.in',
      phone: '+91 98490 22334',
      password: 'Password@123',
      role: 'driver',
      gender: 'male',
      city: 'Hyderabad',
      occupation: 'Senior Solutions Architect',
      organization: 'CyberTowers Tech',
      isEmailVerified: true,
      isPhoneVerified: true,
      isGenderVerified: false,
      genderVerificationStatus: 'unsubmitted',
      isVerifiedDriver: true,
      driverVerificationStatus: 'verified',
      bio: 'Regular NH-65 & NH-44 highway driver. Spacious SUV, clean cabin, and transparent cost sharing.',
      travelPreferences: {
        music: 'love_music',
        smoking: 'no_smoking',
        pets: 'small_pets_ok',
        conversation: 'chatty',
        acPreference: 'ac_preferred',
        luggage: 'large',
      },
      emergencyContacts: [{ name: 'Suresh Rao', phone: '+91 98490 10101', relation: 'Brother' }],
      stats: vikramStats,
      reliabilityScore: computeReliabilityScore(vikramStats),
    },
    {
      fullName: 'Priya Nair',
      email: 'priya@rideconnect.in',
      phone: '+91 99590 33445',
      password: 'Password@123',
      role: 'driver',
      gender: 'female',
      city: 'Hyderabad',
      occupation: 'UX Designer',
      organization: 'Gachibowli Design Studio',
      isEmailVerified: true,
      isPhoneVerified: true,
      isGenderVerified: true,
      genderVerificationStatus: 'verified',
      isVerifiedDriver: true,
      driverVerificationStatus: 'verified',
      bio: 'Daily commuter from Kondapur to Gachibowli & weekend road-tripper. Hosting verified women-only rides!',
      travelPreferences: {
        music: 'soft_only',
        smoking: 'no_smoking',
        pets: 'no_pets',
        conversation: 'balanced',
        acPreference: 'ac_preferred',
        luggage: 'medium',
      },
      emergencyContacts: [{ name: 'Meera Nair', phone: '+91 99590 77665', relation: 'Sister' }],
      stats: priyaStats,
      reliabilityScore: computeReliabilityScore(priyaStats),
    },
    {
      fullName: 'Rohan Sharma',
      email: 'rohan@rideconnect.in',
      phone: '+91 97010 44556',
      password: 'Password@123',
      role: 'passenger',
      gender: 'male',
      city: 'Hyderabad',
      occupation: 'Software Engineer',
      organization: 'Mindspace IT Park',
      isEmailVerified: true,
      isPhoneVerified: true,
      isVerifiedDriver: false,
      driverVerificationStatus: 'pending',
      bio: 'Daily IT corridor commuter looking to share sustainable rides instead of solo cabs.',
      stats: rohanStats,
      reliabilityScore: computeReliabilityScore(rohanStats),
    },
    {
      fullName: 'Sneha Kulkarni',
      email: 'sneha@rideconnect.in',
      phone: '+91 96660 55667',
      password: 'Password@123',
      role: 'passenger',
      gender: 'female',
      city: 'Vijayawada',
      occupation: 'Medical Resident',
      organization: 'City Care Hospital',
      isEmailVerified: true,
      isPhoneVerified: true,
      isGenderVerified: true,
      genderVerificationStatus: 'verified',
      bio: 'Travels weekly between Vijayawada and Hyderabad. Prefers verified women-only rides.',
      emergencyContacts: [{ name: 'Ravi Kulkarni', phone: '+91 96660 11122', relation: 'Father' }],
    },
  ]);

  console.log('[Seed] Creating vehicles...');
  const [vAnanya, vVikram, vPriya] = await Vehicle.create([
    {
      owner: ananya._id,
      make: 'Hyundai',
      model: 'Creta SX',
      year: 2023,
      color: 'Sage Green',
      registrationNumber: 'TS09FC4821',
      vehicleType: 'compact_suv',
      fuelType: 'petrol',
      mileageKmPerLiter: 16.5,
      totalSeats: 4,
      hasAC: true,
      isVerified: true,
    },
    {
      owner: vikram._id,
      make: 'Toyota',
      model: 'Innova Hycross',
      year: 2024,
      color: 'Pearl White',
      registrationNumber: 'TS07JK9012',
      vehicleType: 'mpv',
      fuelType: 'hybrid',
      mileageKmPerLiter: 20,
      totalSeats: 6,
      hasAC: true,
      isVerified: true,
    },
    {
      owner: priya._id,
      make: 'Tata',
      model: 'Nexon EV',
      year: 2024,
      color: 'Teal Mist',
      registrationNumber: 'TS08EV2209',
      vehicleType: 'ev',
      fuelType: 'ev',
      mileageKmPerLiter: 25,
      totalSeats: 4,
      hasAC: true,
      isVerified: true,
    },
  ]);

  console.log('[Seed] Creating trusted communities...');
  const [cHitec, cWomen, cAparna, cVizag] = await Community.create([
    {
      name: 'HITEC & Gachibowli Commuters',
      slug: 'hitec-gachibowli-commuters',
      description: 'Verified software engineers and IT professionals sharing weekday rides along Miyapur, Kondapur, Madhapur, and Financial District.',
      category: 'it_employees',
      city: 'Hyderabad',
      primaryRoute: 'Miyapur ↔ Gachibowli / Hitech City',
      visibility: 'public',
      inviteCode: 'HITEC26',
      creator: vikram._id,
      admins: [vikram._id, ananya._id],
      members: [
        { user: vikram._id, role: 'admin' },
        { user: ananya._id, role: 'admin' },
        { user: priya._id, role: 'member' },
        { user: rohan._id, role: 'member' },
      ],
      rules: ['Be at pickup 5 minutes early.', 'Share fuel/toll honestly.', 'Keep cabin clean & respectful.'],
      ridesCount: 14,
    },
    {
      name: 'SheRides Hyderabad Circle',
      slug: 'sherides-hyderabad-circle',
      description: 'An exclusive, verified women-only community for calm, safe daily commutes and intercity weekend trips across Telangana & AP.',
      category: 'women_circle',
      city: 'Hyderabad',
      primaryRoute: 'Hyderabad ↔ Vijayawada & City Corridors',
      visibility: 'public',
      womenOnly: true,
      inviteCode: 'SHERIDE',
      creator: ananya._id,
      admins: [ananya._id, priya._id],
      members: [
        { user: ananya._id, role: 'admin' },
        { user: priya._id, role: 'admin' },
        { user: sneha._id, role: 'member' },
      ],
      rules: ['Verified female members only.', 'Share live trip status with a trusted contact when desired.', 'Zero tolerance for misconduct.'],
      ridesCount: 9,
    },
    {
      name: 'Aparna Sarovar Residents',
      slug: 'aparna-sarovar-residents',
      description: 'Private carpool group for apartment residents commuting to schools, Financial District offices, and Rajiv Gandhi Airport.',
      category: 'apartment',
      city: 'Hyderabad',
      primaryRoute: 'Nallagandla / Kondapur ↔ Financial District',
      visibility: 'private',
      inviteCode: 'APARNA8',
      creator: priya._id,
      admins: [priya._id],
      members: [
        { user: priya._id, role: 'admin' },
        { user: ananya._id, role: 'member' },
      ],
      rules: ['Residents only — use your tower invite code.', 'No last-minute cancellations without notifying the group.'],
      ridesCount: 6,
    },
    {
      name: 'NH-65 Weekend Travellers',
      slug: 'nh65-weekend-travellers',
      description: 'Regular Friday & Sunday drivers and passengers travelling between Hyderabad, Suryapet, Kodad, Nandigama, Vijayawada, and Visakhapatnam.',
      category: 'neighborhood',
      city: 'Vijayawada',
      primaryRoute: 'Hyderabad ↔ Vijayawada ↔ Visakhapatnam',
      visibility: 'public',
      inviteCode: 'NH65GO',
      creator: vikram._id,
      admins: [vikram._id],
      members: [
        { user: vikram._id, role: 'admin' },
        { user: ananya._id, role: 'member' },
        { user: rohan._id, role: 'member' },
        { user: sneha._id, role: 'member' },
      ],
      rules: ['Confirm luggage size before booking.', 'Flexible highway pickup points agreed in ride chat.'],
      ridesCount: 19,
    },
  ]);

  console.log('[Seed] Creating rich multi-stop intercity, daily & women-only rides...');
  async function publishSeedRide(cfg) {
    const origin = lookupLocation(cfg.origin);
    const destination = lookupLocation(cfg.destination);
    const intermediateStops = (cfg.stops || []).map((name) => ({ ...lookupLocation(name), type: 'both' }));
    const geo = await buildRouteGeometry({
      origin,
      destination,
      intermediateStops,
      departureTime: cfg.departureTime,
      category: cfg.category,
    });
    const exp = calculateRideTripExpenses({
      totalDistanceKm: geo.totalDistanceKm,
      fuelType: cfg.vehicle.fuelType,
      mileageKmPerLiter: cfg.vehicle.mileageKmPerLiter,
      estimatedTollCost: cfg.toll,
      totalSeats: cfg.seats,
    });
    return Ride.create({
      driver: cfg.driver._id,
      vehicle: cfg.vehicle._id,
      vehicleSnapshot: {
        make: cfg.vehicle.make,
        model: cfg.vehicle.model,
        color: cfg.vehicle.color,
        registrationNumber: cfg.vehicle.registrationNumber,
        vehicleType: cfg.vehicle.vehicleType,
        fuelType: cfg.vehicle.fuelType,
        mileageKmPerLiter: cfg.vehicle.mileageKmPerLiter,
        hasAC: cfg.vehicle.hasAC,
      },
      title: `${origin.name} → ${destination.name}`,
      category: cfg.category,
      origin,
      destination,
      stops: geo.stops,
      routePolyline: geo.routePolyline,
      routeSource: geo.routeSource,
      departureDate: futureDate(cfg.dayOffset),
      departureTime: cfg.departureTime,
      estimatedArrivalTime: geo.estimatedArrivalTime,
      estimatedDurationMinutes: geo.estimatedDurationMinutes,
      totalSeats: cfg.seats,
      availableSeats: cfg.seats,
      segmentOccupancy: new Array(Math.max(1, geo.stops.length - 1)).fill(0),
      totalDistanceKm: geo.totalDistanceKm,
      estimatedFuelCost: exp.estimatedFuelCost,
      fuelPricePerLiter: exp.fuelPricePerLiter,
      estimatedTollCost: cfg.toll,
      baseFarePerSeat: cfg.fare || exp.recommendedSeatFare,
      costPerKm: Number(((cfg.fare || exp.recommendedSeatFare) / geo.totalDistanceKm).toFixed(2)),
      preferences: {
        luggage: cfg.luggage || 'medium',
        smoking: 'no_smoking',
        music: cfg.music || 'soft_only',
        instantBook: Boolean(cfg.instantBook),
        maxDetourKm: 6,
      },
      additionalInstructions: cfg.notes,
      womenOnly: Boolean(cfg.womenOnly),
      community: cfg.community ? cfg.community._id : null,
      communityOnly: Boolean(cfg.communityOnly),
      recurring: cfg.recurring || { isRecurring: false, daysOfWeek: [] },
      status: 'scheduled',
      shareToken: crypto.randomBytes(8).toString('hex'),
    });
  }

  const r1 = await publishSeedRide({
    driver: vikram,
    vehicle: vVikram,
    category: 'intercity',
    origin: 'Hyderabad',
    stops: ['LB Nagar', 'Suryapet', 'Kodad', 'Nandigama', 'Vijayawada', 'Eluru', 'Rajahmundry'],
    destination: 'Visakhapatnam',
    dayOffset: 1,
    departureTime: '06:00',
    seats: 4,
    toll: 680,
    fare: 860,
    luggage: 'large',
    instantBook: true,
    community: cVizag,
    notes: 'Starting sharply from Hyderabad. Flexible pickups at LB Nagar & Suryapet bypass. Clean Innova Hycross with generous boot space.',
  });

  const r2 = await publishSeedRide({
    driver: ananya,
    vehicle: vAnanya,
    category: 'intercity',
    origin: 'Hyderabad',
    stops: ['LB Nagar', 'Choutuppal', 'Suryapet', 'Kodad', 'Nandigama'],
    destination: 'Vijayawada',
    dayOffset: 1,
    departureTime: '07:30',
    seats: 3,
    toll: 360,
    fare: 430,
    womenOnly: true,
    community: cWomen,
    instantBook: false,
    notes: 'Verified Women-Only weekend drive to Vijayawada. Safe, calm ride with a 15-min coffee break near Suryapet.',
  });

  const r3 = await publishSeedRide({
    driver: vikram,
    vehicle: vVikram,
    category: 'intercity',
    origin: 'Hyderabad',
    stops: ['Shamshabad Airport', 'Mahabubnagar', 'Kurnool', 'Anantapur', 'Devanahalli'],
    destination: 'Bengaluru',
    dayOffset: 2,
    departureTime: '05:30',
    seats: 4,
    toll: 740,
    fare: 780,
    luggage: 'large',
    instantBook: true,
    notes: 'Direct NH-44 express drive. Great for solo professionals & students heading to Bengaluru.',
  });

  const r4 = await publishSeedRide({
    driver: priya,
    vehicle: vPriya,
    category: 'daily',
    origin: 'Kondapur',
    stops: ['Hitech City', 'Madhapur'],
    destination: 'Gachibowli',
    dayOffset: 0,
    departureTime: '08:45',
    seats: 3,
    toll: 0,
    fare: 50,
    womenOnly: true,
    community: cWomen,
    instantBook: true,
    recurring: { isRecurring: true, daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], label: 'Weekday Morning EV Commute' },
    notes: 'Silent, zero-emission Tata Nexon EV commute. Leaves Kondapur Kothaguda junction at 8:45 AM.',
  });

  const r5 = await publishSeedRide({
    driver: ananya,
    vehicle: vAnanya,
    category: 'daily',
    origin: 'Hafeezpet',
    stops: ['Kondapur', 'Hitech City'],
    destination: 'Financial District',
    dayOffset: 0,
    departureTime: '09:00',
    seats: 3,
    toll: 0,
    fare: 60,
    community: cHitec,
    instantBook: true,
    recurring: { isRecurring: true, daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], label: 'IT Corridor Daily Share' },
    notes: 'Great nearby alternative if you start around Miyapur or Hafeezpet metro!',
  });

  const r6 = await publishSeedRide({
    driver: vikram,
    vehicle: vVikram,
    category: 'daily',
    origin: 'LB Nagar',
    stops: ['Dilsukhnagar', 'Ameerpet', 'Madhapur'],
    destination: 'Hitech City',
    dayOffset: 1,
    departureTime: '08:15',
    seats: 4,
    toll: 0,
    fare: 85,
    community: cHitec,
    recurring: { isRecurring: true, daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], label: 'East-to-West Metro Corridor' },
    notes: 'AC ride across the city with easy pickup near metro exits.',
  });

  const r7 = await publishSeedRide({
    driver: ananya,
    vehicle: vAnanya,
    category: 'intercity',
    origin: 'Hyderabad',
    stops: ['Uppal', 'Bhongir', 'Jangaon'],
    destination: 'Warangal',
    dayOffset: 3,
    departureTime: '08:00',
    seats: 3,
    toll: 120,
    fare: 260,
    notes: 'Smooth Saturday morning ride to Warangal. Comfortable legroom & boot space.',
  });

  const r8 = await publishSeedRide({
    driver: priya,
    vehicle: vPriya,
    category: 'intercity',
    origin: 'Vijayawada',
    stops: ['Nandigama', 'Kodad', 'Suryapet', 'LB Nagar'],
    destination: 'Hyderabad',
    dayOffset: 2,
    departureTime: '14:30',
    seats: 3,
    toll: 340,
    fare: 410,
    womenOnly: true,
    community: cWomen,
    notes: 'Return Sunday afternoon women-only EV carpool back to Hyderabad.',
  });

  const r9 = await publishSeedRide({
    driver: priya,
    vehicle: vPriya,
    category: 'daily',
    origin: 'Kondapur',
    stops: ['Hitech City'],
    destination: 'Financial District',
    dayOffset: 1,
    departureTime: '08:50',
    seats: 3,
    toll: 0,
    fare: 55,
    community: cAparna,
    communityOnly: true,
    recurring: { isRecurring: true, daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], label: 'Residents Only' },
    notes: 'Private Aparna Sarovar residents morning commute.',
  });

  console.log('[Seed] Creating segment-level sample bookings (demonstrating overlapping segments)...');
  // Passenger A: LB Nagar -> Suryapet (indices 1 -> 2)
  const fb1 = calculateSegmentFare(r1, 1, 2, 1);
  await Booking.create({
    ride: r1._id,
    passenger: rohan._id,
    driver: vikram._id,
    segmentStartIndex: 1,
    segmentEndIndex: 2,
    pickupStop: r1.stops[1],
    dropoffStop: r1.stops[2],
    seatsBooked: 1,
    segmentDistanceKm: fb1.segmentDistanceKm,
    totalAmount: fb1.totalContribution,
    fareBreakdown: fb1,
    status: 'confirmed',
    paymentStatus: 'paid',
    shareToken: crypto.randomBytes(8).toString('hex'),
  });

  // Passenger B: Suryapet -> Nandigama (indices 2 -> 4) — shares the seat AFTER Rohan exits!
  const fb2 = calculateSegmentFare(r1, 2, 4, 1);
  await Booking.create({
    ride: r1._id,
    passenger: sneha._id,
    driver: vikram._id,
    segmentStartIndex: 2,
    segmentEndIndex: 4,
    pickupStop: r1.stops[2],
    dropoffStop: r1.stops[4],
    seatsBooked: 1,
    segmentDistanceKm: fb2.segmentDistanceKm,
    totalAmount: fb2.totalContribution,
    fareBreakdown: fb2,
    status: 'confirmed',
    paymentStatus: 'unpaid',
    shareToken: crypto.randomBytes(8).toString('hex'),
  });

  // Women-only sample booking
  const fb3 = calculateSegmentFare(r2, 0, r2.stops.length - 1, 1);
  await Booking.create({
    ride: r2._id,
    passenger: sneha._id,
    driver: ananya._id,
    segmentStartIndex: 0,
    segmentEndIndex: r2.stops.length - 1,
    pickupStop: r2.stops[0],
    dropoffStop: r2.stops[r2.stops.length - 1],
    seatsBooked: 1,
    segmentDistanceKm: fb3.segmentDistanceKm,
    totalAmount: fb3.totalContribution,
    fareBreakdown: fb3,
    status: 'confirmed',
    paymentStatus: 'unpaid',
    shareToken: crypto.randomBytes(8).toString('hex'),
  });

  await Promise.all([r1, r2, r3, r4, r5, r6, r7, r8, r9].map((r) => syncRideSeatCache(r._id)));

  console.log('[Seed] Creating sample reviews, chats & notifications...');
  await Review.create([
    {
      ride: r1._id,
      reviewer: rohan._id,
      reviewee: vikram._id,
      direction: 'passenger_to_driver',
      rating: 5,
      punctuality: 5,
      communication: 5,
      comfort: 5,
      comment: 'Super smooth drive along NH-65! Picked me up right at LB Nagar Metro exit.',
      tags: ['Punctual', 'Clean Car', 'Safe Driving'],
    },
    {
      ride: r2._id,
      reviewer: sneha._id,
      reviewee: ananya._id,
      direction: 'passenger_to_driver',
      rating: 5,
      punctuality: 5,
      communication: 5,
      comfort: 5,
      comment: 'Best women-only intercity experience. Felt completely safe and relaxed throughout!',
      tags: ['Safe & Welcoming', 'On Time', 'Great Conversation'],
    },
    {
      ride: r4._id,
      reviewer: ananya._id,
      reviewee: priya._id,
      direction: 'passenger_to_driver',
      rating: 5,
      punctuality: 5,
      communication: 5,
      comfort: 5,
      comment: 'Silent EV ride every morning makes my commute so much better.',
      tags: ['Eco Friendly', 'Smooth Driving'],
    },
  ]);

  await Message.create([
    {
      channelType: 'ride',
      channelId: r1._id.toString(),
      ride: r1._id,
      sender: vikram._id,
      text: 'Hi everyone! I will be at LB Nagar Metro pillar A12 around 6:25 AM. Ping if you need a 2-min buffer.',
    },
    {
      channelType: 'ride',
      channelId: r1._id.toString(),
      ride: r1._id,
      sender: rohan._id,
      text: 'Perfect, I will be right there with one backpack. Thanks Vikram!',
    },
    {
      channelType: 'community',
      channelId: cHitec._id.toString(),
      community: cHitec._id,
      sender: ananya._id,
      text: 'Good morning HITEC commuters! Sharing 3 seats from Hafeezpet → Financial District at 9:00 AM weekdays.',
    },
    {
      channelType: 'community',
      channelId: cWomen._id.toString(),
      community: cWomen._id,
      sender: priya._id,
      text: 'Welcome to SheRides! Feel free to post your weekend Vijayawada or Warangal carpool schedules here.',
    },
  ]);

  await Notification.create([
    {
      user: ananya._id,
      type: 'booking_confirmed',
      title: 'Welcome to Rideconnect!',
      message: 'Your verified driver badge and Women-Only host access are active.',
      link: '/dashboard',
    },
    {
      user: rohan._id,
      type: 'booking_confirmed',
      title: 'Segment seat confirmed',
      message: 'Your seat on LB Nagar → Suryapet is confirmed with Vikram Rao.',
      link: '/my-rides',
    },
  ]);

  console.log('\n[Seed] ✅ Rideconnect database seeded successfully!');
  console.log('Demo Accounts (all passwords: Password@123):');
  console.log('  • Verified Female Driver : ananya@rideconnect.in');
  console.log('  • Verified Male Driver   : vikram@rideconnect.in');
  console.log('  • EV Women-Only Driver   : priya@rideconnect.in');
  console.log('  • Passenger              : rohan@rideconnect.in');
  console.log('  • Verified Female Pax    : sneha@rideconnect.in');
  console.log('  • Admin                  : admin@rideconnect.in\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
