import crypto from 'crypto';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { signToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendEmail, buildVerificationEmail, buildResetEmail } from '../services/emailService.js';

export const register = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    phone,
    password,
    gender = 'prefer_not_to_say',
    city = 'Hyderabad',
    occupation = '',
    organization = '',
    travelPreferences = {},
  } = req.body;

  if (!fullName || !email || !phone || !password) {
    throw new AppError('Full name, email, phone number, and password are required.', 400);
  }
  if (String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const verifyToken = crypto.randomBytes(24).toString('hex');
  const avatar = req.file ? `/uploads/public/${req.file.filename}` : '';

  const user = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    phone: String(phone).trim(),
    password,
    gender,
    city,
    occupation,
    organization,
    avatar,
    travelPreferences: {
      music: travelPreferences.music || 'flexible',
      smoking: travelPreferences.smoking || 'no_smoking',
      pets: travelPreferences.pets || 'no_pets',
      conversation: travelPreferences.conversation || 'balanced',
      acPreference: travelPreferences.acPreference || 'ac_preferred',
      luggage: travelPreferences.luggage || 'medium',
    },
    emailVerificationToken: verifyToken,
    lastLoginAt: new Date(),
  });

  const verifyUrl = `${env.CLIENT_URL}/auth?mode=verify&token=${verifyToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Rideconnect email',
    html: buildVerificationEmail(user.fullName, verifyUrl),
  }).catch(() => {});

  const token = signToken(user);
  res.status(201).json({
    success: true,
    message: 'Account created! Welcome to Rideconnect.',
    token,
    user: user.toSafeObject(),
    ...(env.NODE_ENV !== 'production' ? { devVerifyToken: verifyToken } : {}),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Please provide both email and password.', 400);
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (user.isSuspended) {
    throw new AppError(
      `Your account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`,
      403
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  res.json({
    success: true,
    message: `Welcome back, ${user.fullName}!`,
    token,
    user: user.toSafeObject(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select(
    '+privateDocuments.drivingLicence.status +privateDocuments.drivingLicence.originalName +privateDocuments.vehicleRC.status +privateDocuments.vehicleRC.originalName +privateDocuments.vehicleInsurance.status +privateDocuments.vehicleInsurance.originalName +privateDocuments.identityProof.status +privateDocuments.identityProof.originalName'
  );
  if (!user) throw new AppError('User not found.', 404);
  const safe = user.toSafeObject();
  // Return ONLY metadata statuses of the user's own docs (never expose other users' docs or file paths)
  safe.documentSummary = {
    drivingLicence: user.privateDocuments?.drivingLicence
      ? { status: user.privateDocuments.drivingLicence.status, originalName: user.privateDocuments.drivingLicence.originalName }
      : null,
    vehicleRC: user.privateDocuments?.vehicleRC
      ? { status: user.privateDocuments.vehicleRC.status, originalName: user.privateDocuments.vehicleRC.originalName }
      : null,
    vehicleInsurance: user.privateDocuments?.vehicleInsurance
      ? { status: user.privateDocuments.vehicleInsurance.status, originalName: user.privateDocuments.vehicleInsurance.originalName }
      : null,
    identityProof: user.privateDocuments?.identityProof
      ? { status: user.privateDocuments.identityProof.status, originalName: user.privateDocuments.identityProof.originalName }
      : null,
  };
  res.json({ success: true, user: safe });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new AppError('Verification token is required.', 400);

  const user = await User.findOne({ emailVerificationToken: token }).select('+emailVerificationToken');
  if (!user) throw new AppError('Invalid or expired verification link.', 400);

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();

  res.json({ success: true, message: 'Email verified successfully!' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new AppError('Email is required.', 400);
  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) {
    return res.json({
      success: true,
      message: 'If that email exists in Rideconnect, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.CLIENT_URL}/auth?mode=reset&token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Rideconnect password reset request',
    html: buildResetEmail(user.fullName, resetUrl),
  }).catch(() => {});

  res.json({
    success: true,
    message: 'Password reset instructions have been sent to your email.',
    ...(env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password || String(password).length < 6) {
    throw new AppError('Valid token and a new password (min 6 characters) are required.', 400);
  }
  const hashed = crypto.createHash('sha256').update(String(token)).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +password');

  if (!user) throw new AppError('Reset link is invalid or has expired.', 400);

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully. You can now log in.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    throw new AppError('Current password and a new password (min 6 characters) are required.', 400);
  }
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect.', 400);
  }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully.' });
});

export const logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});
