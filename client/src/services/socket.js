import { io } from 'socket.io-client';

let socketInstance = null;

export function connectSocket(token) {
  if (socketInstance?.connected) return socketInstance;
  if (!token) return null;

  const url = import.meta.env.VITE_SOCKET_URL || window.location.origin;
  socketInstance = io(url, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
