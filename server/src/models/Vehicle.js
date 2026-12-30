import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    year: { type: Number, min: 1998, max: 2027, default: 2022 },
    color: { type: String, default: 'White', trim: true },
    registrationNumber: { type: String, required: true, trim: true, uppercase: true },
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
    mileageKmPerLiter: { type: Number, default: 16, min: 5, max: 45 },
    totalSeats: { type: Number, default: 4, min: 1, max: 7 },
    hasAC: { type: Boolean, default: true },
    imageUrl: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Vehicle', vehicleSchema);
