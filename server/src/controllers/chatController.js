import Message from '../models/Message.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Community from '../models/Community.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { emitToCommunity, emitToRide, getIO } from '../services/notificationService.js';

export const getChatRooms = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [driverRides, passengerBookings, myCommunities] = await Promise.all([
    Ride.find({ driver: userId, status: { $in: ['scheduled', 'in_progress', 'completed'] } })
      .select('origin destination departureDate departureTime womenOnly status')
      .sort({ departureDate: -1 })
      .limit(15),
    Booking.find({ passenger: userId, status: { $in: ['pending', 'confirmed', 'completed'] } })
      .populate('ride', 'origin destination departureDate departureTime womenOnly status')
      .sort({ createdAt: -1 })
      .limit(15),
    Community.find({ 'members.user': userId }).select('name slug category womenOnly members').limit(15),
  ]);

  const seenRides = new Set();
  const rideRooms = [];

  for (const r of driverRides) {
    seenRides.add(r._id.toString());
    rideRooms.push({
      channelType: 'ride',
      channelId: r._id.toString(),
      title: `${r.origin.name} → ${r.destination.name}`,
      subtitle: `Host · ${r.departureTime}`,
      womenOnly: r.womenOnly,
      status: r.status,
    });
  }
  for (const b of passengerBookings) {
    if (!b.ride || seenRides.has(b.ride._id.toString())) continue;
    seenRides.add(b.ride._id.toString());
    rideRooms.push({
      channelType: 'ride',
      channelId: b.ride._id.toString(),
      title: `${b.ride.origin.name} → ${b.ride.destination.name}`,
      subtitle: `Passenger (${b.status}) · ${b.ride.departureTime}`,
      womenOnly: b.ride.womenOnly,
      status: b.ride.status,
    });
  }

  const communityRooms = myCommunities.map((c) => ({
    channelType: 'community',
    channelId: c._id.toString(),
    title: c.name,
    subtitle: `${c.members.length} members`,
    womenOnly: c.womenOnly,
  }));

  res.json({ success: true, rideRooms, communityRooms });
});

export const getMessages = asyncHandler(async (req, res) => {
  const { channelType, channelId } = req.params;
  if (!['ride', 'community', 'direct'].includes(channelType)) {
    throw new AppError('Invalid chat channel.', 400);
  }

  // Authorize access
  if (channelType === 'ride') {
    const ride = await Ride.findById(channelId);
    if (!ride) throw new AppError('Ride not found.', 404);
    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isBooking = await Booking.exists({
      ride: channelId,
      passenger: req.user._id,
      status: { $in: ['pending', 'confirmed', 'completed'] },
    });
    if (!isDriver && !isBooking && req.user.role !== 'admin') {
      throw new AppError('Only ride participants can access this chat.', 403);
    }
  } else if (channelType === 'community') {
    const community = await Community.findById(channelId);
    if (!community) throw new AppError('Community not found.', 404);
    const isMember = community.members.some((m) => m.user.toString() === req.user._id.toString());
    if (community.visibility === 'private' && !isMember && req.user.role !== 'admin') {
      throw new AppError('Join this community to view messages.', 403);
    }
  }

  const messages = await Message.find({ channelType, channelId })
    .populate('sender', 'fullName avatar isVerifiedDriver isGenderVerified')
    .sort({ createdAt: 1 })
    .limit(120);

  res.json({ success: true, messages });
});

export const postMessage = asyncHandler(async (req, res) => {
  const { channelType, channelId } = req.params;
  const { text, messageType = 'text', location } = req.body;
  if (!text || !String(text).trim()) throw new AppError('Message cannot be empty.', 400);

  const msg = await Message.create({
    channelType,
    channelId,
    ride: channelType === 'ride' ? channelId : undefined,
    community: channelType === 'community' ? channelId : undefined,
    sender: req.user._id,
    text: String(text).trim().slice(0, 2000),
    messageType,
    location,
    readBy: [req.user._id],
  });

  const populated = await msg.populate('sender', 'fullName avatar isVerifiedDriver isGenderVerified');

  if (channelType === 'ride') {
    emitToRide(channelId, 'chat:message', populated);
  } else if (channelType === 'community') {
    emitToCommunity(channelId, 'chat:message', populated);
  } else if (channelType === 'direct') {
    const io = getIO();
    if (io) {
      channelId.split(':').forEach((uid) => io.to(`user:${uid}`).emit('chat:message', populated));
    }
  }

  res.status(201).json({ success: true, message: populated });
});
