/**
 * ezPrint Server
 * Express + Socket.IO + PocketBase
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const { connectDatabase } = require('./config/pocketbase');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/upload');
const cafeRoutes = require('./routes/cafe');
const { initSocketService } = require('./services/socket');
const { startCleanupService } = require('./services/cleanup');

const app = express();
const server = http.createServer(app);

const corsOptions = {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));
app.use(express.json());
app.set('trust proxy', 1); // trust Cloudflare / reverse proxy

const io = new Server(server, {
  cors: corsOptions,
  maxHttpBufferSize: 20 * 1024 * 1024,
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.set('io', io);

// Serve mobile web app
const mobilePath = path.join(__dirname, '..', 'mobile');
app.use('/m', express.static(mobilePath, { index: 'index.html' }));

app.use('/api/admin', adminRoutes);
app.use('/api', uploadRoutes);
app.use('/api/cafe', cafeRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    environment: process.env.NODE_ENV || 'development',
    database: 'pocketbase',
  });
});

initSocketService(io);

async function startServer() {
  try {
    await connectDatabase();
    startCleanupService(60000);

    const PORT = process.env.PORT || 3001;
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🖨️  ezPrint Server running on port ${PORT}`);
      console.log(`   API:    http://localhost:${PORT}/api`);
      console.log(`   Cafe:   http://localhost:${PORT}/api/cafe`);
      console.log(`   Mobile: http://localhost:${PORT}/m`);
      console.log(`   Health: http://localhost:${PORT}/api/health`);
      console.log(`   Env:    ${process.env.NODE_ENV || 'development'}\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();

module.exports = { app, server, io };
