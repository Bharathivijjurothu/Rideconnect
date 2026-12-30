import mongoose from 'mongoose';

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, maxlength: 800 },
    category: {
      type: String,
      enum: ['college', 'it_employees', 'office_commuters', 'apartment', 'neighborhood', 'friends_family', 'women_circle'],
      default: 'office_commuters',
    },
    city: { type: String, default: 'Hyderabad', trim: true },
    primaryRoute: { type: String, default: '', trim: true },
    coverImage: { type: String, default: '' },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    womenOnly: { type: Boolean, default: false },
    inviteCode: { type: String, unique: true, sparse: true, uppercase: true },

    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['admin', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    pendingRequests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        note: { type: String, default: '' },
        requestedAt: { type: Date, default: Date.now },
      },
    ],
    verificationDomain: { type: String, default: '' }, // e.g., company/college hint
    rules: [{ type: String }],
    ridesCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Community', communitySchema);
