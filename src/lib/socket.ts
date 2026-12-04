import { io, type Socket } from 'socket.io-client';
let socket: Socket | null = null;
export function connectSocket(token: string): Socket {
  socket?.disconnect();
  socket = io(import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5000', { auth: { token }, withCredentials: true });
  // Re-broadcast as a window event so any component (navbar badge, notifications page) can react.
  socket.on('notification:new', (n) => window.dispatchEvent(new CustomEvent('taskflow:notification', { detail: n })));
  return socket;
}
export function disconnectSocket() { socket?.disconnect(); socket = null; }
export const getSocket = () => socket;
