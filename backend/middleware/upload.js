const multer = require('multer');
const path = require('path');
const env = require('../config/env');

const ALLOWED_MEETING_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.zip',
  '.pptx',
  '.xlsx',
]);

const ALLOWED_MEETING_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const ALLOWED_AVATAR_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_AVATAR_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const meetingFileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MEETING_EXTENSIONS.has(ext) || !ALLOWED_MEETING_MIMES.has(file.mimetype)) {
      return cb(
        new Error(
          'Unsupported file type. Allowed formats: PDF, DOCX, DOC, TXT, CSV, PNG, JPG, WEBP, ZIP, PPTX, XLSX.'
        )
      );
    }
    cb(null, true);
  },
});

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_AVATAR_EXTENSIONS.has(ext) || !ALLOWED_AVATAR_MIMES.has(file.mimetype)) {
      return cb(new Error('Unsupported image format. Allowed: PNG, JPG, JPEG, WEBP.'));
    }
    cb(null, true);
  },
});

module.exports = {
  meetingFileUpload,
  avatarUpload,
  ALLOWED_MEETING_EXTENSIONS,
};
