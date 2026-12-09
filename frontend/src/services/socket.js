import { io } from 'socket.io-client';

export function createSocket(token) {
  const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
  return io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
  });
}
