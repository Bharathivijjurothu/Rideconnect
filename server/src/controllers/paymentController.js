import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createPaymentOrder, verifyPaymentSignature } from '../services/paymentService.js';
import { createNotification } from '../services/notificationService.js';

export const createOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId).populate('ride', 'origin destination');
  if (!booking) throw new AppError('Booking not found.', 404);
  if (booking.passenger.toString() !== req.user._id.toString()) {
    throw new AppError('Only the passenger can initiate payment for this booking.', 403);
  }
  if (booking.status !== 'confirmed' && booking.status !== 'completed') {
    throw new AppError('Payment can be made once the driver confirms your booking.', 400);
  }
  if (booking.paymentStatus === 'paid') {
    throw new AppError('This booking is already paid.', 400);
  }

  const receipt = `rc_${booking._id.toString().slice(-8)}_${Date.now()}`;
  const order = await createPaymentOrder({
    amountInr: booking.totalAmount,
    receipt,
    notes: {
      bookingId: booking._id.toString(),
      route: `${booking.pickupStop.name} to ${booking.dropoffStop.name}`,
    },
  });

  const payment = await Payment.create({
    booking: booking._id,
    ride: booking.ride._id,
    payer: req.user._id,
    driver: booking.driver,
    amount: booking.totalAmount,
    currency: 'INR',
    provider: order.provider,
    razorpayOrderId: order.orderId,
    receipt,
    status: 'created',
  });

  res.status(201).json({
    success: true,
    paymentId: payment._id,
    order,
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { paymentId, orderId, razorpayPaymentId, signature } = req.body;
  const payment = await Payment.findById(paymentId);
  if (!payment) throw new AppError('Payment record not found.', 404);
  if (payment.payer.toString() !== req.user._id.toString()) {
    throw new AppError('Unauthorized.', 403);
  }

  const finalPaymentId =
    razorpayPaymentId ||
    (payment.provider === 'demo_sandbox' ? `pay_demo_${crypto.randomBytes(6).toString('hex')}` : '');

  const ok = verifyPaymentSignature({
    provider: payment.provider,
    orderId: orderId || payment.razorpayOrderId,
    paymentId: finalPaymentId,
    signature,
  });

  if (!ok) {
    payment.status = 'failed';
    await payment.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  payment.razorpayPaymentId = finalPaymentId;
  payment.razorpaySignature = signature || 'demo_verified';
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();

  const booking = await Booking.findById(payment.booking);
  if (booking) {
    booking.paymentStatus = 'paid';
    booking.paymentId = payment._id;
    await booking.save();

    await createNotification({
      user: booking.driver,
      type: 'payment_success',
      title: 'Shared Contribution Received',
      message: `${req.user.fullName} paid ₹${payment.amount} for ${booking.pickupStop.name} → ${booking.dropoffStop.name}.`,
      link: '/payments',
    });
  }

  res.json({
    success: true,
    message:
      payment.provider === 'demo_sandbox'
        ? `Payment of ₹${payment.amount} confirmed (Test Sandbox Mode).`
        : `Payment of ₹${payment.amount} verified via Razorpay!`,
    payment,
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [paid, received] = await Promise.all([
    Payment.find({ payer: userId })
      .populate('driver', 'fullName avatar')
      .populate('ride', 'origin destination departureDate')
      .sort({ createdAt: -1 }),
    Payment.find({ driver: userId })
      .populate('payer', 'fullName avatar')
      .populate('ride', 'origin destination departureDate')
      .sort({ createdAt: -1 }),
  ]);

  const totalPaid = paid.filter((p) => p.status === 'paid').reduce((a, b) => a + b.amount, 0);
  const totalEarned = received.filter((p) => p.status === 'paid').reduce((a, b) => a + b.amount, 0);

  res.json({ success: true, paid, received, totalPaid, totalEarned });
});
