const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parseCsv = (value, fallback = []) => {
  if (!value || typeof value !== 'string') return fallback;
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrls: parseCsv(process.env.CLIENT_URL, ['http://localhost:5173', 'http://127.0.0.1:5173']),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexmeet',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  storageProvider: process.env.STORAGE_PROVIDER === 's3' ? 's3' : 'local',
  maxFileSizeBytes: (Number(process.env.MAX_FILE_SIZE_MB) || 25) * 1024 * 1024,
  s3: {
    bucket: process.env.S3_BUCKET || '',
    region: process.env.S3_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
  webrtc: {
    stunServers: parseCsv(
      process.env.STUN_SERVERS,
      ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']
    ),
    turnUrl: process.env.TURN_URL || '',
    turnUsername: process.env.TURN_USERNAME || '',
    turnCredential: process.env.TURN_CREDENTIAL || '',
  },
  tlsCertPath: process.env.TLS_CERT_PATH || '',
  tlsKeyPath: process.env.TLS_KEY_PATH || '',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  console.warn('[security] JWT_SECRET not set in .env — using ephemeral in-memory secret for this dev session.');
  env.jwtSecret = require('crypto').randomBytes(48).toString('hex');
}

module.exports = env;
