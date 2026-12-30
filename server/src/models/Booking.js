import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true, index: true },
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    segmentStartIndex: { type: Number, required: true, min: 0 },
    segmentEndIndex: { type: Number, required: true, min: 1 },
    pickupStop: {
      name: { type: String, required: true },
      city: String,
      lat: Number,
      lng: Number,
      estimatedTime: String,
      order: Number,
    },
    dropoffStop: {
      name: { type: String, required: true },
      city: String,
      lat: Number,
      lng: Number,
      estimatedTime: String,
      order: Number,
    },

    seatsBooked: { type: Number, required: true, min: 1, max: 6 },
    segmentDistanceKm: { type: Number, required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    fareBreakdown: {
      totalTripDistanceKm: Number,
      segmentDistanceKm: Number,
      segmentRatio: Number,
      fuelShare: Number,
      tollShare: Number,
      perSeatFare: Number,
      seatsBooked: Number,
      totalContribution: Number,
      estimatedCabCost: Number,
      estimatedSavings: Number,
      disclaimer: String,
    },

    matchMeta: {
      matchPercentage: { type: Number, default: 100 },
      pickupProximityKm: { type: Number, default: 0 },
      dropoffProximityKm: { type: Number, default: 0 },
      additionalMinutes: { type: Number, default: 0 },
    },

    passengerNote: { type: String, default: '', maxlength: 400 },
    luggageCount: { type: Number, default: 1, min: 0, max: 5 },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed', 'no_show'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'refunded'],
      default: 'unpaid',
    },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },

    arrivalStatus: {
      type: String,
      enum: ['pending', 'on_time', 'slightly_late', 'late'],
      default: 'pending',
    },
    respondedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: String, enum: ['passenger', 'driver', 'admin', ''] , default: '' },
    shareToken: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ ride: 1, passenger: 1, status: 1 });

export default mongoose.model('Booking', bookingSchema);
