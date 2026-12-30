import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    channelType: {
      type: String,
      enum: ['ride', 'community', 'direct'],
      required: true,
      index: true,
    },
    channelId: { type: String, required: true, index: true },
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    messageType: {
      type: String,
      enum: ['text', 'location', 'system', 'pickup_update'],
      default: 'text',
    },
    location: {
      lat: Number,
      lng: Number,
      label: String,
    },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

messageSchema.index({ channelType: 1, channelId: 1, createdAt: 1 });

export default mongoose.model('Message', messageSchema);
