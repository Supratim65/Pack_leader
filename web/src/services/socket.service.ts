import { io, Socket } from 'socket.io-client';
import { SocketEvents } from '@packleader/shared';
import { AUTH_TOKEN_KEY } from '../config/api';

let socket: Socket | null = null;

export function connectSocket(token?: string): Socket {
  if (socket?.connected) {
    return socket;
  }

  const effectiveToken = token || localStorage.getItem(AUTH_TOKEN_KEY) || undefined;
  const rawSocketUrl = (
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  )
    .trim()
    .replace(/\/api\/?$/, '')
    .replace(/\/+$/, '');
  const socketOrigin = rawSocketUrl || window.location.origin;

  socket = io(socketOrigin, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 1000,
    auth: effectiveToken ? { token: effectiveToken } : undefined,
  });

  socket.on(SocketEvents.CONNECTION, () => {
    console.log('[Socket.IO] Connected successfully:', socket?.id);
  });

  socket.on(SocketEvents.DISCONNECT, (reason) => {
    console.log('[Socket.IO] Disconnected:', reason);
  });

  socket.on(SocketEvents.CONNECT_ERROR, (error) => {
    console.warn('[Socket.IO] Connect error:', error.message);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket(): Socket | null {
  return socket;
}

export function joinTripRoom(tripId: string, userId: string, name?: string): void {
  socket?.emit(SocketEvents.TRIP_JOIN, { tripId, userId, name });
}

export function leaveTripRoom(tripId: string, userId: string): void {
  socket?.emit(SocketEvents.TRIP_LEAVE, { tripId, userId });
}
