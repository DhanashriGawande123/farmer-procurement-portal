import { io } from 'socket.io-client';

// http://localhost:5000/api  ->  http://localhost:5000
const URL = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');

let socket = null;

export function getSocket() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  if (!socket) {
    socket = io(URL, { auth: (cb) => cb({ token: localStorage.getItem('token') }) });
  }
  return socket;
}

export function closeSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}