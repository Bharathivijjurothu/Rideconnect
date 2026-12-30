import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import Booking from '../models/Booking.js';
import Community from '../models/Community.js';
import Message from '../models/Message.js';
import { attachSocketIO } from '../services/notificationService.js';

export function initSocket(io) {
  attachSocketIO(io);

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('fullName avatar role isSuspended');
      if (!user || user.isSuspended) {
        return next(new Error('Unauthorized'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    if (socket.user.role === 'admin') {
      socket.join('admins');
    }

    // Join ride room (driver or booked passenger or admin)
    socket.on('ride:join', async ({ rideId }) => {
      if (!rideId) return;
      const ride = await Ride.findById(rideId).select('driver');
      if (!ride) return;
      const isDriver = ride.driver.toString() === userId;
      const isAdmin = socket.user.role === 'admin';
      const hasBooking = await Booking.exists({
        ride: rideId,
        passenger: userId,
        status: { $in: ['pending', 'confirmed', 'completed'] },
      });
      if (isDriver || isAdmin || hasBooking) {
        socket.join(`ride:${rideId}`);
      }
    });

    socket.on('ride:leave', ({ rideId }) => {
      if (rideId) socket.leave(`ride:${rideId}`);
    });

    // Join community room (authorized members only)
    socket.on('community:join', async ({ communityId }) => {
      if (!communityId) return;
      const community = await Community.findById(communityId).select('visibility members admins creator');
      if (!community) return;
      const isMember =
        community.members.some((m) => m.user.toString() === userId) ||
        community.admins.some((a) => a.toString() === userId) ||
        community.creator.toString() === userId ||
        socket.user.role === 'admin';
      if (isMember || community.visibility === 'public') {
        socket.join(`community:${communityId}`);
      }
    });

    socket.on('community:leave', ({ communityId }) => {
      if (communityId) socket.leave(`community:${communityId}`);
    });

    // Send chat message over socket (also supported via REST API)
    socket.on('chat:send', async ({ channelType, channelId, text, messageType = 'text', location }) => {
      try {
        if (!channelType || !channelId || !String(text || '').trim()) return;
        const msg = await Message.create({
          channelType,
          channelId,
          ride: channelType === 'ride' ? channelId : undefined,
          community: channelType === 'community' ? channelId : undefined,
          sender: userId,
          text: String(text).trim().slice(0, 2000),
          messageType,
          location,
          readBy: [userId],
        });
        const populated = await msg.populate('sender', 'fullName avatar isVerifiedDriver isGenderVerified');
        if (channelType === 'ride') {
          io.to(`ride:${channelId}`).emit('chat:message', populated);
        } else if (channelType === 'community') {
          io.to(`community:${channelId}`).emit('chat:message', populated);
        } else if (channelType === 'direct') {
          const parts = channelId.split(':');
          parts.forEach((uid) => io.to(`user:${uid}`).emit('chat:message', populated));
        }
      } catch (err) {
        socket.emit('chat:error', { message: err.message });
      }
    });

    socket.on('chat:typing', ({ channelType, channelId, isTyping }) => {
      const room =
        channelType === 'ride'
          ? `ride:${channelId}`
          : channelType === 'community'
          ? `community:${channelId}`
          : null;
      if (room) {
        socket.to(room).emit('chat:typing', {
          userId,
          fullName: socket.user.fullName,
          channelType,
          channelId,
          isTyping: Boolean(isTyping),
        });
      }
    });

    // Live driver location streaming during active trip
    socket.on('trip:location_update', async ({ rideId, lat, lng, heading = 0 }) => {
      try {
        if (!rideId || lat == null || lng == null) return;
        const ride = await Ride.findOneAndUpdate(
          { _id: rideId, driver: userId, status: 'in_progress' },
          {
            $set: {
              liveLocation: {
                lat: Number(lat),
                lng: Number(lng),
                heading: Number(heading) || 0,
                updatedAt: new Date(),
                isSharing: true,
              },
            },
          },
          { new: true }
        );
        if (ride) {
          io.to(`ride:${rideId}`).emit('trip:location', {
            rideId,
            lat: Number(lat),
            lng: Number(lng),
            heading: Number(heading) || 0,
            updatedAt: ride.liveLocation.updatedAt,
          });
        }
      } catch {
        // silent guard
      }
    });
  });
}
