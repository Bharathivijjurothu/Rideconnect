import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    relation: { type: String, default: 'Family', trim: true },
  },
  { _id: true }
);

const privateDocumentSchema = new mongoose.Schema(
  {
    filename: { type: String },
    originalName: { type: String },
    mimeType: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    remarks: { type: String, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: [true, 'Full name is required'], trim: true, maxlength: 100 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },
    avatar: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 400 },
    role: { type: String, enum: ['passenger', 'driver', 'admin'], default: 'passenger' },
    isDriverEnabled: { type: Boolean, default: true },
    gender: {
      type: String,
      enum: ['female', 'male', 'non_binary', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    city: { type: String, default: 'Hyderabad', trim: true },
    occupation: { type: String, default: '', trim: true },
    organization: { type: String, default: '', trim: true },

    // Verification statuses
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },

    // Gender & Identity Verification (required for Women-Only access)
    isGenderVerified: { type: Boolean, default: false },
    genderVerificationStatus: {
      type: String,
      enum: ['unsubmitted', 'pending', 'verified', 'rejected'],
      default: 'unsubmitted',
    },

    // Driver verification
    driverVerificationStatus: {
      type: String,
      enum: ['unsubmitted', 'pending', 'verified', 'rejected'],
      default: 'unsubmitted',
    },
    driverVerificationRemarks: { type: String, default: '' },
    isVerifiedDriver: { type: Boolean, default: false },

    // Private sensitive docs — NEVER returned in public/standard API queries
    privateDocuments: {
      drivingLicence: { type: privateDocumentSchema, select: false },
      vehicleRC: { type: privateDocumentSchema, select: false },
      vehicleInsurance: { type: privateDocumentSchema, select: false },
      identityProof: { type: privateDocumentSchema, select: false },
    },

    // Preferences
    travelPreferences: {
      music: { type: String, enum: ['love_music', 'soft_only', 'quiet', 'flexible'], default: 'flexible' },
      smoking: { type: String, enum: ['no_smoking', 'breaks_only', 'allowed'], default: 'no_smoking' },
      pets: { type: String, enum: ['no_pets', 'small_pets_ok', 'allowed'], default: 'no_pets' },
      conversation: { type: String, enum: ['chatty', 'balanced', 'quiet'], default: 'balanced' },
      acPreference: { type: String, enum: ['ac_preferred', 'non_ac', 'flexible'], default: 'ac_preferred' },
      luggage: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
    },

    privacySettings: {
      showPhoneAfterBooking: { type: Boolean, default: true },
      showEmailPublicly: { type: Boolean, default: false },
      showOrganization: { type: Boolean, default: true },
      allowCommunityInvites: { type: Boolean, default: true },
    },

    emergencyContacts: [emergencyContactSchema],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Stats & Reliability
    stats: {
      totalRides: { type: Number, default: 0 },
      completedRides: { type: Number, default: 0 },
      cancelledRides: { type: Number, default: 0 },
      asDriverCompleted: { type: Number, default: 0 },
      asPassengerCompleted: { type: Number, default: 0 },
      onTimeArrivals: { type: Number, default: 0 },
      lateArrivals: { type: Number, default: 0 },
      noShows: { type: Number, default: 0 },
      totalBookingsMade: { type: Number, default: 0 },
      fulfilledBookings: { type: Number, default: 0 },
      co2SavedKg: { type: Number, default: 0 },
      distanceSharedKm: { type: Number, default: 0 },
      moneySavedInr: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      totalReviews: { type: Number, default: 0 },
    },
    reliabilityScore: {
      score: { type: Number, default: 85, min: 0, max: 100 },
      tier: {
        type: String,
        enum: ['Platinum', 'Gold', 'Trusted', 'Building', 'At Risk'],
        default: 'Trusted',
      },
      breakdown: {
        completionRate: { type: Number, default: 100 },
        punctualityRate: { type: Number, default: 100 },
        fulfilmentRate: { type: Number, default: 100 },
        ratingFactor: { type: Number, default: 85 },
        cancellationPenalty: { type: Number, default: 0 },
        noShowPenalty: { type: Number, default: 0 },
      },
      updatedAt: { type: Date, default: Date.now },
    },

    isSuspended: { type: Boolean, default: false },
    suspensionReason: { type: String, default: '' },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject({ virtuals: true });
  delete obj.password;
  delete obj.privateDocuments;
  delete obj.emailVerificationToken;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

userSchema.methods.toPublicProfile = function () {
  return {
    _id: this._id,
    fullName: this.fullName,
    avatar: this.avatar,
    bio: this.bio,
    city: this.city,
    occupation: this.occupation,
    organization: this.privacySettings?.showOrganization ? this.organization : '',
    gender: this.gender === 'female' && this.isGenderVerified ? 'female' : undefined,
    isEmailVerified: this.isEmailVerified,
    isPhoneVerified: this.isPhoneVerified,
    isGenderVerified: this.isGenderVerified,
    isVerifiedDriver: this.isVerifiedDriver,
    driverVerificationStatus: this.driverVerificationStatus,
    travelPreferences: this.travelPreferences,
    stats: this.stats,
    reliabilityScore: this.reliabilityScore,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
