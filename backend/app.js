const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { sanitizeRequest } = require('./middleware/validate');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const meetingRoutes = require('./routes/meetingRoutes');
const fileRoutes = require('./routes/fileRoutes');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientUrls.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(sanitizeRequest);
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'NexMeet API',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/files', fileRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: `File exceeds the maximum allowed size of ${Math.round(
          env.maxFileSizeBytes / (1024 * 1024)
        )} MB.`,
      });
    }
    return res.status(400).json({ error: err.message });
  }

  if (err.message && err.message.startsWith('Unsupported')) {
    return res.status(400).json({ error: err.message });
  }

  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'CORS policy blocked this request origin.' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[server error]', err);
  }
  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal server error.' : err.message,
  });
});

module.exports = app;
