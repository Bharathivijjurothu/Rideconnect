import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import Vehicle from '../models/Vehicle.js';
import Community from '../models/Community.js';
import Review from '../models/Review.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification, emitToAdmins } from '../services/notificationService.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['fullName', 'phone', 'bio', 'city', 'occupation', 'organization', 'gender', 'travelPreferences', 'privacySettings', 'isDriverEnabled'];
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found.', 404);

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      if (field === 'gender' && req.body.gender !== user.gender && user.isGenderVerified) {
        // Changing gender revokes verified status until re-verified
        user.isGenderVerified = false;
        user.genderVerificationStatus = 'unsubmitted';
      }
      if (typeof req.body[field] === 'object' && !Array.isArray(req.body[field]) && user[field]) {
        user[field] = { ...user[field].toObject?.() || user[field], ...req.body[field] };
      } else {
        user[field] = req.body[field];
      }
    }
  }

  await user.save();
  res.json({ success: true, message: 'Profile updated.', user: user.toSafeObject() });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please select an image file.', 400);
  const user = await User.findById(req.user._id);
  user.avatar = `/uploads/public/${req.file.filename}`;
  await user.save();
  res.json({ success: true, message: 'Profile picture updated.', avatar: user.avatar, user: user.toSafeObject() });
});

export const uploadVerificationDocument = asyncHandler(async (req, res) => {
  const docType = req.params.docType;
  const validTypes = ['drivingLicence', 'vehicleRC', 'vehicleInsurance', 'identityProof'];
  if (!validTypes.includes(docType)) {
    throw new AppError('Invalid document type.', 400);
  }
  if (!req.file) throw new AppError('Please upload a valid document (JPG, PNG, WebP, or PDF).', 400);

  const user = await User.findById(req.user._id).select('+privateDocuments');
  user.privateDocuments = user.privateDocuments || {};
  user.privateDocuments[docType] = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    uploadedAt: new Date(),
    status: 'pending',
    remarks: '',
  };

  if (['drivingLicence', 'vehicleRC', 'vehicleInsurance'].includes(docType)) {
    user.driverVerificationStatus = 'pending';
  }
  if (docType === 'identityProof') {
    user.genderVerificationStatus = 'pending';
  }

  await user.save();

  emitToAdmins('admin:verification_submitted', {
    userId: user._id,
    fullName: user.fullName,
    docType,
  });

  res.status(201).json({
    success: true,
    message: `${docType} uploaded securely and submitted for admin verification.`,
    status: user.privateDocuments[docType].status,
    originalName: user.privateDocuments[docType].originalName,
  });
});

// Admin-only secure document stream (never exposed publicly!)
export const viewPrivateDocument = asyncHandler(async (req, res) => {
  const { userId, docType } = req.params;
  const isOwner = req.user._id.toString() === userId;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to access this private document.', 403);
  }
  const validTypes = ['drivingLicence', 'vehicleRC', 'vehicleInsurance', 'identityProof'];
  if (!validTypes.includes(docType)) throw new AppError('Invalid document type.', 400);

  const user = await User.findById(userId).select(`+privateDocuments.${docType}`);
  const doc = user?.privateDocuments?.[docType];
  if (!doc?.filename) throw new AppError('Document not found.', 404);

  const filePath = path.join(env.PRIVATE_UPLOADS_DIR, path.basename(doc.filename));
  if (!fs.existsSync(filePath)) throw new AppError('Stored document file is missing.', 404);

  res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(filePath).pipe(res);
});

export const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) throw new AppError('User not found.', 404);

  const [vehicles, communities, reviews] = await Promise.all([
    Vehicle.find({ owner: user._id, isActive: true }).select('-owner'),
    Community.find({ 'members.user': user._id, visibility: 'public' }).select('name slug category city womenOnly ridesCount members'),
    Review.find({ reviewee: user._id })
      .populate('reviewer', 'fullName avatar isVerifiedDriver')
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  res.json({
    success: true,
    profile: user.toPublicProfile(),
    vehicles,
    communities: communities.map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      category: c.category,
      city: c.city,
      womenOnly: c.womenOnly,
      memberCount: c.members.length,
    })),
    reviews,
  });
});

export const manageEmergencyContacts = asyncHandler(async (req, res) => {
  const { name, phone, relation } = req.body;
  if (!name || !phone) throw new AppError('Contact name and phone are required.', 400);
  const user = await User.findById(req.user._id);
  if (user.emergencyContacts.length >= 5) {
    throw new AppError('You can add up to 5 emergency contacts.', 400);
  }
  user.emergencyContacts.push({ name: name.trim(), phone: phone.trim(), relation: relation || 'Family' });
  await user.save();
  res.status(201).json({ success: true, message: 'Emergency contact added.', emergencyContacts: user.emergencyContacts });
});

export const deleteEmergencyContact = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.emergencyContacts = user.emergencyContacts.filter((c) => c._id.toString() !== req.params.contactId);
  await user.save();
  res.json({ success: true, message: 'Emergency contact removed.', emergencyContacts: user.emergencyContacts });
});

export const toggleBlockUser = asyncHandler(async (req, res) => {
  const targetId = req.params.userId;
  if (targetId === req.user._id.toString()) {
    throw new AppError('You cannot block yourself.', 400);
  }
  const user = await User.findById(req.user._id);
  const idx = user.blockedUsers.findIndex((id) => id.toString() === targetId);
  let blocked = false;
  if (idx >= 0) {
    user.blockedUsers.splice(idx, 1);
  } else {
    user.blockedUsers.push(targetId);
    blocked = true;
  }
  await user.save();
  res.json({
    success: true,
    blocked,
    message: blocked ? 'User blocked.' : 'User unblocked.',
    blockedUsers: user.blockedUsers,
  });
});

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const [
    upcomingBookings,
    publishedRides,
    pendingRequests,
    myCommunities,
    monthlyBookings,
    monthlyRides,
  ] = await Promise.all([
    Booking.find({ passenger: userId, status: { $in: ['pending', 'confirmed'] } })
      .populate({
        path: 'ride',
        populate: { path: 'driver', select: 'fullName avatar reliabilityScore isVerifiedDriver' },
      })
      .sort({ createdAt: -1 })
      .limit(5),
    Ride.find({ driver: userId, status: { $in: ['scheduled', 'in_progress'] } })
      .sort({ departureDate: 1 })
      .limit(5),
    Booking.find({ driver: userId, status: 'pending' })
      .populate('passenger', 'fullName avatar reliabilityScore isGenderVerified stats')
      .populate('ride', 'origin destination departureDate departureTime womenOnly')
      .sort({ createdAt: -1 })
      .limit(6),
    Community.find({ 'members.user': userId }).select('name slug category womenOnly members ridesCount'),
    Booking.find({
      passenger: userId,
      status: { $in: ['confirmed', 'completed'] },
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }),
    Ride.find({
      driver: userId,
      status: { $in: ['scheduled', 'in_progress', 'completed'] },
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }),
  ]);

  const monthlyDistanceKm = Math.round(
    monthlyBookings.reduce((acc, b) => acc + (b.segmentDistanceKm || 0), 0) +
      monthlyRides.reduce((acc, r) => acc + (r.totalDistanceKm || 0), 0)
  );
  const monthlySavingsInr = Math.round(
    monthlyBookings.reduce((acc, b) => acc + (b.fareBreakdown?.estimatedSavings || 0), 0)
  );
  const monthlyCo2Kg = Number((monthlyDistanceKm * 0.145).toFixed(1));

  res.json({
    success: true,
    summary: {
      upcomingBookings,
      publishedRides,
      pendingRequests,
      communitiesCount: myCommunities.length,
      communities: myCommunities.map((c) => ({
        _id: c._id,
        name: c.name,
        slug: c.slug,
        category: c.category,
        womenOnly: c.womenOnly,
        memberCount: c.members.length,
        ridesCount: c.ridesCount,
      })),
      monthlyStats: {
        ridesCount: monthlyBookings.length + monthlyRides.length,
        distanceKm: monthlyDistanceKm,
        savingsInr: monthlySavingsInr,
        co2SavedKg: monthlyCo2Kg,
      },
    },
  });
});

export const verifyPhoneInstantDemo = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.isPhoneVerified = true;
  await user.save();
  await createNotification({
    user: user._id,
    type: 'verification_update',
    title: 'Phone Verified',
    message: 'Your phone number has been verified on Rideconnect.',
    link: '/profile',
  });
  res.json({ success: true, message: 'Phone number verified!', user: user.toSafeObject() });
});
