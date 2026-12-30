import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true, index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    direction: { type: String, enum: ['passenger_to_driver', 'driver_to_passenger'], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    punctuality: { type: Number, min: 1, max: 5, default: 5 },
    communication: { type: Number, min: 1, max: 5, default: 5 },
    comfort: { type: Number, min: 1, max: 5, default: 5 },
    comment: { type: String, default: '', maxlength: 600 },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

reviewSchema.index({ ride: 1, reviewer: 1, reviewee: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
