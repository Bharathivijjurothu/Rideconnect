import { Router } from 'express';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { uploadPublicImage, uploadPrivateDoc } from '../middleware/upload.js';

import * as authCtrl from '../controllers/authController.js';
import * as userCtrl from '../controllers/userController.js';
import * as vehicleCtrl from '../controllers/vehicleController.js';
import * as rideCtrl from '../controllers/rideController.js';
import * as bookingCtrl from '../controllers/bookingController.js';
import * as communityCtrl from '../controllers/communityController.js';
import * as chatCtrl from '../controllers/chatController.js';
import * as safetyCtrl from '../controllers/safetyController.js';
import * as paymentCtrl from '../controllers/paymentController.js';
import * as reviewCtrl from '../controllers/reviewController.js';
import * as notifCtrl from '../controllers/notificationController.js';
import * as adminCtrl from '../controllers/adminController.js';
import * as assistantCtrl from '../controllers/assistantController.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({ success: true, service: 'Rideconnect API', timestamp: new Date().toISOString() });
});

// Auth
router.post('/auth/register', uploadPublicImage.single('avatar'), authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', protect, authCtrl.getMe);
router.post('/auth/verify-email', authCtrl.verifyEmail);
router.post('/auth/forgot-password', authCtrl.forgotPassword);
router.post('/auth/reset-password', authCtrl.resetPassword);
router.post('/auth/change-password', protect, authCtrl.changePassword);

// Users & Profiles
router.get('/users/dashboard', protect, userCtrl.getDashboardSummary);
router.put('/users/profile', protect, userCtrl.updateProfile);
router.post('/users/avatar', protect, uploadPublicImage.single('avatar'), userCtrl.uploadAvatar);
router.post('/users/documents/:docType', protect, uploadPrivateDoc.single('document'), userCtrl.uploadVerificationDocument);
router.get('/users/:userId/documents/:docType', protect, userCtrl.viewPrivateDocument);
router.post('/users/emergency-contacts', protect, userCtrl.manageEmergencyContacts);
router.delete('/users/emergency-contacts/:contactId', protect, userCtrl.deleteEmergencyContact);
router.post('/users/verify-phone', protect, userCtrl.verifyPhoneInstantDemo);
router.post('/users/:userId/block', protect, userCtrl.toggleBlockUser);
router.get('/users/:userId/public', optionalAuth, userCtrl.getPublicProfile);

// Vehicles
router.get('/vehicles', protect, vehicleCtrl.getMyVehicles);
router.post('/vehicles', protect, uploadPublicImage.single('image'), vehicleCtrl.createVehicle);
router.put('/vehicles/:id', protect, uploadPublicImage.single('image'), vehicleCtrl.updateVehicle);
router.delete('/vehicles/:id', protect, vehicleCtrl.deleteVehicle);

// Locations & Rides
router.get('/rides/locations', rideCtrl.getLocations);
router.get('/rides/popular-routes', rideCtrl.getPopularRoutes);
router.post('/rides/estimate', rideCtrl.estimateRideCost);
router.get('/rides/search', optionalAuth, rideCtrl.searchRides);
router.get('/rides/mine', protect, rideCtrl.getMyPublishedRides);
router.get('/rides/shared/:token', rideCtrl.getSharedTripByToken);
router.post('/rides', protect, rideCtrl.createRide);
router.get('/rides/:id', optionalAuth, rideCtrl.getRideById);
router.put('/rides/:id', protect, rideCtrl.updateRide);
router.post('/rides/:id/cancel', protect, rideCtrl.cancelRide);
router.post('/rides/:id/start', protect, rideCtrl.startRide);
router.post('/rides/:id/complete', protect, rideCtrl.completeRide);

// Bookings
router.get('/bookings/mine', protect, bookingCtrl.getMyBookings);
router.post('/bookings', protect, bookingCtrl.createBooking);
router.post('/bookings/:id/respond', protect, bookingCtrl.respondToBooking);
router.post('/bookings/:id/cancel', protect, bookingCtrl.cancelBooking);

// Communities
router.get('/communities', optionalAuth, communityCtrl.listCommunities);
router.post('/communities', protect, communityCtrl.createCommunity);
router.get('/communities/:idOrSlug', optionalAuth, communityCtrl.getCommunityDetail);
router.post('/communities/:id/join', protect, communityCtrl.joinCommunity);
router.post('/communities/:id/leave', protect, communityCtrl.leaveCommunity);
router.post('/communities/:id/requests', protect, communityCtrl.respondMembershipRequest);

// Chat
router.get('/chat/rooms', protect, chatCtrl.getChatRooms);
router.get('/chat/:channelType/:channelId/messages', protect, chatCtrl.getMessages);
router.post('/chat/:channelType/:channelId/messages', protect, chatCtrl.postMessage);

// Safety & Reports
router.post('/safety/sos', protect, safetyCtrl.triggerSOS);
router.get('/safety/my-incidents', protect, safetyCtrl.getMySafetyIncidents);
router.post('/safety/report', protect, safetyCtrl.createReport);

// Payments
router.post('/payments/create-order', protect, paymentCtrl.createOrder);
router.post('/payments/verify', protect, paymentCtrl.verifyPayment);
router.get('/payments/mine', protect, paymentCtrl.getMyPayments);

// Reviews
router.post('/reviews', protect, reviewCtrl.createReview);
router.get('/reviews/user/:userId', reviewCtrl.getUserReviews);

// Notifications
router.get('/notifications', protect, notifCtrl.getNotifications);
router.post('/notifications/read-all', protect, notifCtrl.markAllRead);
router.post('/notifications/:id/read', protect, notifCtrl.markAsRead);

// AI Assistant (LLM + Vector RAG over PDF + Live MongoDB)
router.get('/assistant/status', assistantCtrl.getAssistantStatus);
router.get('/assistant/guide-pdf', assistantCtrl.downloadGuidePdf);
router.post('/assistant/ingest-pdf', protect, authorize('admin'), uploadPrivateDoc.single('pdf'), assistantCtrl.uploadAndIngestPdf);
router.post('/assistant/chat', optionalAuth, assistantCtrl.chatWithAssistant);

// Admin
router.use('/admin', protect, authorize('admin'));
router.get('/admin/overview', adminCtrl.getOverview);
router.get('/admin/users', adminCtrl.listUsers);
router.post('/admin/users/:userId/verify', adminCtrl.reviewVerification);
router.post('/admin/users/:userId/suspend', adminCtrl.toggleSuspension);
router.get('/admin/incidents', adminCtrl.listSafetyIncidents);
router.put('/admin/incidents/:id', adminCtrl.updateSafetyIncident);
router.get('/admin/reports', adminCtrl.listReports);
router.put('/admin/reports/:id', adminCtrl.updateReport);

export default router;
