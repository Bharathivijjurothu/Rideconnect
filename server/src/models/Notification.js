import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'booking_request',
        'booking_confirmed',
        'booking_rejected',
        'booking_cancelled',
        'ride_started',
        'ride_completed',
        'ride_cancelled',
        'payment_success',
        'message',
        'community_invite',
        'community_approved',
        'community_request',
        'verification_update',
        'sos_alert',
        'review_received',
        'system',
      ],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
