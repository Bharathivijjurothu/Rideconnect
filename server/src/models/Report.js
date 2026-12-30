import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: {
      type: String,
      enum: ['user', 'ride', 'community', 'message'],
      required: true,
    },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    targetRide: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    targetCommunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
    reason: {
      type: String,
      enum: [
        'harassment',
        'safety_concern',
        'fake_profile',
        'no_show',
        'overcharging',
        'inappropriate_behavior',
        'spam',
        'other',
      ],
      required: true,
    },
    details: { type: String, default: '', maxlength: 1000 },
    status: {
      type: String,
      enum: ['open', 'under_review', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    adminAction: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Report', reportSchema);
