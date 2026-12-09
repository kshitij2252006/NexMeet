const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const isTest = env.nodeEnv === 'test';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts from this IP. Please try again in 15 minutes.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please slow down and try again shortly.',
  },
});

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: isTest ? 500 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Upload rate limit exceeded. Please wait before uploading more files.',
  },
});

module.exports = { authLimiter, apiLimiter, uploadLimiter };
