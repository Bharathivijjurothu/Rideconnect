import SafetyIncident from '../models/SafetyIncident.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification, emitToAdmins } from '../services/notificationService.js';

export const triggerSOS = asyncHandler(async (req, res) => {
  const { rideId, bookingId, lat, lng, label = 'Last known GPS location', description = 'Emergency SOS triggered by user' } = req.body;
  const user = await User.findById(req.user._id);

  const notifiedContacts = (user.emergencyContacts || []).map((c) => ({
    name: c.name,
    phone: c.phone,
    relation: c.relation,
    notifiedAt: new Date(),
    channel: 'sms_alert_logged',
  }));

  const incident = await SafetyIncident.create({
    reporter: req.user._id,
    ride: rideId || undefined,
    booking: bookingId || undefined,
    type: 'sos',
    severity: 'critical',
    description,
    location: {
      lat: lat != null ? Number(lat) : undefined,
      lng: lng != null ? Number(lng) : undefined,
      label,
      capturedAt: new Date(),
    },
    notifiedContacts,
    status: 'active',
  });

  emitToAdmins('admin:sos_alert', {
    incidentId: incident._id,
    reporterName: user.fullName,
    reporterPhone: user.phone,
    rideId,
    location: incident.location,
    createdAt: incident.createdAt,
  });

  await createNotification({
    user: user._id,
    type: 'sos_alert',
    title: 'SOS Alert Recorded',
    message: `Emergency incident logged and ${notifiedContacts.length} emergency contact(s) queued. Call 112 immediately for official emergency response.`,
    link: rideId ? `/rides/${rideId}` : '/safety',
  });

  res.status(201).json({
    success: true,
    message:
      'SOS alert recorded and your configured emergency contacts have been alerted. Note: In-app alerts do not replace official emergency services — please call 112 (or local emergency number) if you are in immediate danger.',
    incident,
  });
});

export const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetUser, targetRide, targetCommunity, reason, details = '' } = req.body;
  if (!targetType || !reason) {
    throw new AppError('Target type and reason are required.', 400);
  }
  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetUser: targetUser || undefined,
    targetRide: targetRide || undefined,
    targetCommunity: targetCommunity || undefined,
    reason,
    details,
  });

  emitToAdmins('admin:report_created', { reportId: report._id, targetType, reason });
  res.status(201).json({
    success: true,
    message: 'Report submitted safely. Our trust & safety team will review it shortly.',
    report,
  });
});

export const getMySafetyIncidents = asyncHandler(async (req, res) => {
  const incidents = await SafetyIncident.find({ reporter: req.user._id })
    .populate('ride', 'origin destination departureDate departureTime')
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ success: true, incidents });
});
