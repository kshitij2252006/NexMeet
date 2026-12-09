const http = require('http');
const https = require('https');
const fs = require('fs');
const { Server } = require('socket.io');

const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const createMeetingSocketServer = require('./sockets/meetingSocket');

async function startServer() {
  await connectDB();

  let server;
  if (env.tlsCertPath && env.tlsKeyPath && fs.existsSync(env.tlsCertPath) && fs.existsSync(env.tlsKeyPath)) {
    const tlsOptions = {
      cert: fs.readFileSync(env.tlsCertPath),
      key: fs.readFileSync(env.tlsKeyPath),
    };
    server = https.createServer(tlsOptions, app);
    console.log('[tls] HTTPS server enabled with configured certificate.');
  } else {
    server = http.createServer(app);
  }

  const io = new Server(server, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    maxHttpBufferSize: 1e6,
  });

  app.set('io', io);
  createMeetingSocketServer(io);

  server.listen(env.port, () => {
    console.log(`[server] NexMeet backend listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async () => {
    console.log('[server] Shutting down gracefully...');
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[startup] Failed to start server:', err);
  process.exit(1);
});
