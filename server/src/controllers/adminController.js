import User from '../models/User.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Community from '../models/Community.js';
import SafetyIncident from '../models/SafetyIncident.js';
import Report from '../models/Report.js';
import Payment from '../models/Payment.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';

export const getOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    verifiedDrivers,
    womenVerified,
    pendingVerifications,
    activeRides,
    totalBookings,
    communities,
    activeSOS,
    openReports,
    paymentsAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isVerifiedDriver: true }),
    User.countDocuments({ gender: 'female', isGenderVerified: true }),
    User.countDocuments({
      $or: [{ driverVerificationStatus: 'pending' }, { genderVerificationStatus: 'pending' }],
    }),
    Ride.countDocuments({ status: { $in: ['scheduled', 'in_progress'] } }),
    Booking.countDocuments(),
    Community.countDocuments(),
    SafetyIncident.countDocuments({ status: { $in: ['active', 'acknowledged'] } }),
    Report.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      verifiedDrivers,
      womenVerified,
      pendingVerifications,
      activeRides,
      totalBookings,
      communities,
      activeSOS,
      openReports,
      totalVolumeInr: paymentsAgg[0]?.total || 0,
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { q = '', filter = '' } = req.query;
  const query = {};
  if (q) {
    query.$or = [
      { fullName: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
      { city: new RegExp(q, 'i') },
    ];
  }
  if (filter === 'pending_verification') {
    query.$or = [{ driverVerificationStatus: 'pending' }, { genderVerificationStatus: 'pending' }];
  } else if (filter === 'suspended') {
    query.isSuspended = true;
  } else if (filter === 'drivers') {
    query.isVerifiedDriver = true;
  }

  const users = await User.find(query)
    .select('+privateDocuments.drivingLicence.status +privateDocuments.drivingLicence.originalName +privateDocuments.vehicleRC.status +privateDocuments.vehicleRC.originalName +privateDocuments.vehicleInsurance.status +privateDocuments.vehicleInsurance.originalName +privateDocuments.identityProof.status +privateDocuments.identityProof.originalName')
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({
    success: true,
    users: users.map((u) => {
      const safe = u.toSafeObject();
      safe.documentSummary = {
        drivingLicence: u.privateDocuments?.drivingLicence?.status ? u.privateDocuments.drivingLicence : null,
        vehicleRC: u.privateDocuments?.vehicleRC?.status ? u.privateDocuments.vehicleRC : null,
        vehicleInsurance: u.privateDocuments?.vehicleInsurance?.status ? u.privateDocuments.vehicleInsurance : null,
        identityProof: u.privateDocuments?.identityProof?.status ? u.privateDocuments.identityProof : null,
      };
      return safe;
    }),
  });
});

export const reviewVerification = asyncHandler(async (req, res) => {
  const { type, status, remarks = '' } = req.body; // type: 'driver' | 'gender', status: 'verified' | 'rejected'
  const user = await User.findById(req.params.userId).select('+privateDocuments');
  if (!user) throw new AppError('User not found.', 404);

  if (type === 'driver') {
    user.driverVerificationStatus = status;
    user.isVerifiedDriver = status === 'verified';
    user.driverVerificationRemarks = remarks;
    if (user.privateDocuments?.drivingLicence) user.privateDocuments.drivingLicence.status = status === 'verified' ? 'approved' : 'rejected';
    if (user.privateDocuments?.vehicleRC) user.privateDocuments.vehicleRC.status = status === 'verified' ? 'approved' : 'rejected';
    if (user.privateDocuments?.vehicleInsurance) user.privateDocuments.vehicleInsurance.status = status === 'verified' ? 'approved' : 'rejected';
  } else if (type === 'gender') {
    user.genderVerificationStatus = status;
    user.isGenderVerified = status === 'verified' && user.gender === 'female';
    if (user.privateDocuments?.identityProof) user.privateDocuments.identityProof.status = status === 'verified' ? 'approved' : 'rejected';
  } else {
    throw new AppError('Invalid verification type.', 400);
  }

  await user.save();

  await createNotification({
    user: user._id,
    type: 'verification_update',
    title: `${type === 'driver' ? 'Driver' : 'Identity'} Verification ${status === 'verified' ? 'Approved' : 'Updated'}`,
    message:
      status === 'verified'
        ? `Congratulations! Your ${type === 'driver' ? 'Verified Driver badge' : 'Women-Only verified access'} is now active.`
        : `Your ${type} verification needs attention${remarks ? `: ${remarks}` : '.'}`,
    link: '/profile',
  });

  res.json({ success: true, message: `User ${type} verification marked as ${status}.`, user: user.toSafeObject() });
});

export const toggleSuspension = asyncHandler(async (req, res) => {
  const { suspend, reason = '' } = req.body;
  const user = await User.findById(req.params.userId);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'admin') throw new AppError('Cannot suspend an admin account.', 400);

  user.isSuspended = Boolean(suspend);
  user.suspensionReason = suspend ? reason || 'Policy violation' : '';
  await user.save();

  res.json({
    success: true,
    message: user.isSuspended ? 'Account suspended.' : 'Account reinstated.',
    user: user.toSafeObject(),
  });
});

export const listSafetyIncidents = asyncHandler(async (_req, res) => {
  const incidents = await SafetyIncident.find()
    .populate('reporter', 'fullName email phone avatar')
    .populate('ride', 'origin destination departureDate departureTime womenOnly status')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, incidents });
});

export const updateSafetyIncident = asyncHandler(async (req, res) => {
  const { status, adminNotes = '' } = req.body;
  const incident = await SafetyIncident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found.', 404);
  if (status) incident.status = status;
  if (adminNotes) incident.adminNotes = adminNotes;
  if (status === 'resolved' || status === 'false_alarm') {
    incident.resolvedBy = req.user._id;
    incident.resolvedAt = new Date();
  }
  await incident.save();
  res.json({ success: true, message: 'Incident updated.', incident });
});

export const listReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'fullName email')
    .populate('targetUser', 'fullName email')
    .populate('targetRide', 'origin destination')
    .populate('targetCommunity', 'name slug')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, reports });
});

export const updateReport = asyncHandler(async (req, res) => {
  const { status, adminAction = '' } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError('Report not found.', 404);
  if (status) report.status = status;
  report.adminAction = adminAction;
  report.reviewedBy = req.user._id;
  report.reviewedAt = new Date();
  await report.save();
  res.json({ success: true, message: 'Report updated.', report });
});
