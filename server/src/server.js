require('dotenv').config();
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const User = require('./models/User');
const { setIO } = require('./utils/realtime');

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

const origins = (process.env.CLIENT_URL || '*').split(',').map((s) => s.trim());
const io = new Server(server, {
  cors: { origin: origins.includes('*') ? true : origins, credentials: true },
});
setIO(io);

// JWT-authenticated sockets
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id role name');
    if (!user) return next(new Error('User not found'));
    socket.user = user;
    next();
  } catch (e) {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.user._id}`);
  socket.join(`role:${socket.user.role}`);
});

connectDB()
  .then(() => {
    server.listen(PORT, () => console.log(`Sahulat API running on port ${PORT}`));
  })
  .catch((e) => {
    console.error('Could not connect to MongoDB:', e.message);
    console.error('Check MONGO_URI in .env and Atlas Network Access (allow your IP / 0.0.0.0/0).');
    process.exit(1);
  });
