// Holds the Socket.IO instance so routes can emit events.
// On serverless hosts (Vercel) there is no socket server, so every call is safely a no-op.
let io = null;

module.exports = {
  setIO(instance) {
    io = instance;
  },
  emitToUser(userId, event, payload) {
    if (io) io.to(`user:${String(userId)}`).emit(event, payload);
  },
  emitToRole(role, event, payload) {
    if (io) io.to(`role:${role}`).emit(event, payload);
  },
  emitToRoom(room, event, payload) {
    if (io) io.to(room).emit(event, payload);
  },
};
