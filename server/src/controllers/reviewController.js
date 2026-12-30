import Review from '../models/Review.js';
import Ride from '../models/Ride.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { recalculateUserReliability } from '../services/reliabilityService.js';
import { createNotification } from '../services/notificationService.js';

export const createReview = asyncHandler(async (req, res) => {
  const { rideId, bookingId, revieweeId, rating, punctuality = 5, communication = 5, comfort = 5, comment = '', tags = [] } = req.body;
  if (!rideId || !revieweeId || !rating) {
    throw new AppError('Ride, reviewee, and rating (1–5) are required.', 400);
  }
  if (revieweeId === req.user._id.toString()) {
    throw new AppError('You cannot review yourself.', 400);
  }

  const ride = await Ride.findById(rideId);
  if (!ride) throw new AppError('Ride not found.', 404);

  const direction = ride.driver.toString() === req.user._id.toString() ? 'driver_to_passenger' : 'passenger_to_driver';

  const review = await Review.findOneAndUpdate(
    { ride: rideId, reviewer: req.user._id, reviewee: revieweeId },
    {
      ride: rideId,
      booking: bookingId || undefined,
      reviewer: req.user._id,
      reviewee: revieweeId,
      direction,
      rating: Math.max(1, Math.min(5, Number(rating))),
      punctuality: Math.max(1, Math.min(5, Number(punctuality))),
      communication: Math.max(1, Math.min(5, Number(communication))),
      comfort: Math.max(1, Math.min(5, Number(comfort))),
      comment,
      tags: Array.isArray(tags) ? tags : [],
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Recalculate average rating & reliability score
  const statsAgg = await Review.aggregate([
    { $match: { reviewee: review.reviewee } },
    { $group: { _id: '$reviewee', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (statsAgg[0]) {
    await User.findByIdAndUpdate(review.reviewee, {
      $set: {
        'stats.averageRating': Number(statsAgg[0].avg.toFixed(2)),
        'stats.totalReviews': statsAgg[0].count,
      },
    });
    await recalculateUserReliability(review.reviewee);
  }

  await createNotification({
    user: revieweeId,
    type: 'review_received',
    title: 'New Review Received',
    message: `${req.user.fullName} rated you ${review.rating}/5 stars.`,
    link: `/users/${revieweeId}`,
  });

  res.status(201).json({ success: true, message: 'Thank you for your review!', review });
});

export const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.userId })
    .populate('reviewer', 'fullName avatar isVerifiedDriver')
    .populate('ride', 'origin destination departureDate')
    .sort({ createdAt: -1 });
  res.json({ success: true, reviews });
});
