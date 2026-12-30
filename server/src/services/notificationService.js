import Notification from '../models/Notification.js';

let ioRef = null;

export function attachSocketIO(io) {
  ioRef = io;
}

export function getIO() {
  return ioRef;
}

export async function createNotification({ user, type = 'system', title, message, link = '', meta = {} }) {
  try {
    const notif = await Notification.create({
      user,
      type,
      title,
      message,
      link,
      meta,
    });
    if (ioRef) {
      ioRef.to(`user:${user.toString()}`).emit('notification:new', notif);
    }
    return notif;
  } catch (err) {
    console.warn('[NotificationService] Failed to create notification:', err.message);
    return null;
  }
}

export function emitToRide(rideId, event, payload) {
  if (ioRef) {
    ioRef.to(`ride:${rideId.toString()}`).emit(event, payload);
  }
}

export function emitToCommunity(communityId, event, payload) {
  if (ioRef) {
    ioRef.to(`community:${communityId.toString()}`).emit(event, payload);
  }
}

export function emitToAdmins(event, payload) {
  if (ioRef) {
    ioRef.to('admins').emit(event, payload);
  }
}
