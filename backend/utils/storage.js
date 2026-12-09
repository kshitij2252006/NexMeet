const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');

function ensureLocalDir(subDir = '') {
  const target = path.resolve(UPLOADS_ROOT, subDir);
  if (!target.startsWith(UPLOADS_ROOT)) {
    throw new Error('Invalid upload directory path');
  }
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  return target;
}

function getS3Client() {
  const { S3Client } = require('@aws-sdk/client-s3');
  const config = {
    region: env.s3.region,
    credentials: {
      accessKeyId: env.s3.accessKeyId,
      secretAccessKey: env.s3.secretAccessKey,
    },
  };
  if (env.s3.endpoint) {
    config.endpoint = env.s3.endpoint;
    config.forcePathStyle = true;
  }
  return new S3Client(config);
}

function sanitizeDisplayName(originalName) {
  const base = path.basename(originalName || 'file');
  return base.replace(/[^\w.\-() ]+/g, '_').slice(0, 200) || 'file';
}

async function saveFile({ buffer, originalName, mimeType, folder = 'meetings' }) {
  const ext = path.extname(originalName || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  const storageKey = `${folder}/${uuidv4()}${ext}`;

  if (env.storageProvider === 's3') {
    if (!env.s3.bucket || !env.s3.accessKeyId || !env.s3.secretAccessKey) {
      throw new Error('S3 storage provider is enabled, but S3 credentials/bucket are missing.');
    }
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: storageKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return {
      storageProvider: 's3',
      storageKey,
      sanitizedName: sanitizeDisplayName(originalName),
    };
  }

  ensureLocalDir(folder);
  const fullPath = path.resolve(UPLOADS_ROOT, storageKey);
  if (!fullPath.startsWith(UPLOADS_ROOT)) {
    throw new Error('Path traversal rejected');
  }
  await fs.promises.writeFile(fullPath, buffer);
  return {
    storageProvider: 'local',
    storageKey,
    sanitizedName: sanitizeDisplayName(originalName),
  };
}

async function getFileStream({ storageProvider, storageKey }) {
  if (storageProvider === 's3') {
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const client = getS3Client();
    const response = await client.send(
      new GetObjectCommand({
        Bucket: env.s3.bucket,
        Key: storageKey,
      })
    );
    return response.Body;
  }

  const fullPath = path.resolve(UPLOADS_ROOT, storageKey);
  if (!fullPath.startsWith(UPLOADS_ROOT)) {
    throw new Error('Path traversal rejected');
  }
  if (!fs.existsSync(fullPath)) {
    const err = new Error('Stored file not found');
    err.statusCode = 404;
    throw err;
  }
  return fs.createReadStream(fullPath);
}

async function deleteFile({ storageProvider, storageKey }) {
  if (!storageKey) return;
  if (storageProvider === 's3') {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: env.s3.bucket,
        Key: storageKey,
      })
    );
    return;
  }
  const fullPath = path.resolve(UPLOADS_ROOT, storageKey);
  if (fullPath.startsWith(UPLOADS_ROOT) && fs.existsSync(fullPath)) {
    await fs.promises.unlink(fullPath);
  }
}

module.exports = {
  saveFile,
  getFileStream,
  deleteFile,
  sanitizeDisplayName,
};
