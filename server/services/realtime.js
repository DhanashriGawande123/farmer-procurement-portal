const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

exports.init = (httpServer) => {
  io = new Server(httpServer, { cors: { origin: process.env.CLIENT_URL } });

  // Only logged-in users can connect
  io.use((socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      socket.userId = payload.id;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
  });
};

// Tells every connected screen to re-fetch (carries no personal data)
exports.emitQueueChanged = (centerId) => {
  if (io) io.emit('queue:changed', { centerId: String(centerId) });
};

// Tells one user about a new notification
exports.emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};