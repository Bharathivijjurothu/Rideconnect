import mongoose from 'mongoose';

const safetyIncidentSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    type: {
      type: String,
      enum: ['sos', 'route_deviation', 'unsafe_driving', 'harassment', 'emergency_share', 'other'],
      default: 'sos',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'critical',
    },
    description: { type: String, default: '', maxlength: 1000 },
    location: {
      lat: Number,
      lng: Number,
      label: String,
      capturedAt: { type: Date, default: Date.now },
    },
    notifiedContacts: [
      {
        name: String,
        phone: String,
        relation: String,
        notifiedAt: Date,
        channel: String,
      },
    ],
    status: {
      type: String,
      enum: ['active', 'acknowledged', 'resolved', 'false_alarm'],
      default: 'active',
      index: true,
    },
    adminNotes: { type: String, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('SafetyIncident', safetyIncidentSchema);
