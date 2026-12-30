import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from './errorHandler.js';

export function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  let token = null;

  if (header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
  } else if (req.query?.token) {
    token = String(req.query.token);
  }

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const decoded = jwt.verify(token, env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }
  if (user.isSuspended) {
    throw new AppError(
      `Your account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`,
      403
    );
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  try {
    const token = header.slice(7).trim();
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && !user.isSuspended) {
      req.user = user;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
});

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    const allowed = roles.includes(req.user.role) || (roles.includes('driver') && req.user.isDriverEnabled) || (roles.includes('passenger'));
    if (roles.includes('admin') && req.user.role !== 'admin') {
      return next(new AppError('Admin authorization required.', 403));
    }
    if (!allowed) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
}

export function requireWomenEligible(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Please sign in with a verified woman account to access women-only rides.', 401));
  }
  if (req.user.role === 'admin') return next();
  if (req.user.gender !== 'female') {
    return next(
      new AppError(
        'Women-only rides are strictly reserved for verified female members.',
        403
      )
    );
  }
  if (!req.user.isGenderVerified) {
    return next(
      new AppError(
        'Please complete identity/gender verification in your profile before booking or publishing a women-only ride.',
        403
      )
    );
  }
  next();
}
