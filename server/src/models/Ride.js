import mongoose from 'mongoose';

const geoPointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const stopSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    type: { type: String, enum: ['origin', 'pickup', 'dropoff', 'both', 'destination'], default: 'both' },
    estimatedMinutesFromStart: { type: Number, default: 0 },
    cumulativeDistanceKm: { type: Number, default: 0 },
    estimatedTime: { type: String, default: '' },
  },
  { _id: true }
);

const rideSchema = new mongoose.Schema(
  {
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    vehicleSnapshot: {
      make: String,
      model: String,
      color: String,
      registrationNumber: String,
      vehicleType: {
        type: String,
        enum: ['hatchback', 'sedan', 'suv', 'mpv', 'ev', 'compact_suv'],
        default: 'sedan',
      },
      fuelType: {
        type: String,
        enum: ['petrol', 'diesel', 'ev', 'cng', 'hybrid'],
        default: 'petrol',
      },
      mileageKmPerLiter: { type: Number, default: 16 },
      hasAC: { type: Boolean, default: true },
      imageUrl: String,
    },

    title: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['daily', 'intercity'],
      default: 'intercity',
      index: true,
    },

    origin: {
      name: { type: String, required: true, trim: true },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    destination: {
      name: { type: String, required: true, trim: true },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },

    stops: [stopSchema],
    routePolyline: [geoPointSchema],
    routeSource: { type: String, enum: ['google_directions', 'corridor_network', 'interpolated'], default: 'corridor_network' },

    departureDate: { type: Date, required: true, index: true },
    departureTime: { type: String, required: true }, // "07:30"
    estimatedArrivalTime: { type: String, default: '' },
    estimatedDurationMinutes: { type: Number, default: 0 },

    totalSeats: { type: Number, required: true, min: 1, max: 6 },
    availableSeats: { type: Number, required: true, min: 0, max: 6 },
    // Per-segment occupancy is dynamically computed from confirmed bookings,
    // and cached here as an array of length (stops.length - 1) for quick display.
    segmentOccupancy: [{ type: Number }],

    totalDistanceKm: { type: Number, required: true, min: 1 },
    estimatedFuelCost: { type: Number, default: 0 },
    fuelPricePerLiter: { type: Number, default: 108 },
    estimatedTollCost: { type: Number, default: 0 },
    otherSharedCost: { type: Number, default: 0 },
    baseFarePerSeat: { type: Number, required: true, min: 0 }, // full origin->destination recommended/set fare
    costPerKm: { type: Number, default: 2.5 },

    preferences: {
      luggage: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
      smoking: { type: String, enum: ['no_smoking', 'breaks_only', 'allowed'], default: 'no_smoking' },
      music: { type: String, enum: ['love_music', 'soft_only', 'quiet', 'flexible'], default: 'soft_only' },
      pets: { type: Boolean, default: false },
      instantBook: { type: Boolean, default: false },
      maxDetourKm: { type: Number, default: 6 },
    },
    additionalInstructions: { type: String, default: '', maxlength: 800 },

    womenOnly: { type: Boolean, default: false, index: true },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null, index: true },
    communityOnly: { type: Boolean, default: false },

    recurring: {
      isRecurring: { type: Boolean, default: false },
      daysOfWeek: [{ type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }],
      label: { type: String, default: '' },
    },

    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },

    liveLocation: {
      lat: Number,
      lng: Number,
      heading: Number,
      updatedAt: Date,
      isSharing: { type: Boolean, default: false },
    },
    shareToken: { type: String, default: '' },
    version: { type: Number, default: 0 }, // optimistic concurrency guard for segment booking
  },
  { timestamps: true }
);

rideSchema.index({ departureDate: 1, status: 1, womenOnly: 1, category: 1 });
rideSchema.index({ 'origin.city': 'text', 'origin.name': 'text', 'destination.city': 'text', 'destination.name': 'text' });

export default mongoose.model('Ride', rideSchema);
