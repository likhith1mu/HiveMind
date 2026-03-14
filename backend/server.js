const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.IO for real-time community chat
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// Rate limiting
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many requests, please try again later' }
}));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend in production
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profiles', require('./routes/profiles'));
app.use('/api/posts', require('./routes/posts'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all for React SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// ─── Socket.IO: Real-time community chat ───────────────────────────────────
const chatHistory = []; // In-memory recent messages (last 50)

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Send recent chat history to new user
  socket.emit('chat:history', chatHistory.slice(-50));

  // User joins with their info
  socket.on('user:join', (userData) => {
    socket.userData = userData;
    socket.broadcast.emit('user:joined', { username: userData.username });
  });

  // New chat message
  socket.on('chat:message', (data) => {
    const message = {
      id: Date.now(),
      username: socket.userData?.username || 'Anonymous',
      avatar: socket.userData?.avatar || null,
      text: data.text?.trim().slice(0, 500),
      timestamp: new Date().toISOString()
    };

    if (!message.text) return;

    chatHistory.push(message);
    if (chatHistory.length > 200) chatHistory.shift();

    io.emit('chat:message', message);
  });

  // Typing indicator
  socket.on('chat:typing', (isTyping) => {
    socket.broadcast.emit('chat:typing', {
      username: socket.userData?.username,
      isTyping
    });
  });

  socket.on('disconnect', () => {
    if (socket.userData?.username) {
      socket.broadcast.emit('user:left', { username: socket.userData.username });
    }
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 HiveMind server running on port ${PORT}`);
  console.log(`📡 Socket.IO enabled for real-time chat`);
});

module.exports = { app, io };
