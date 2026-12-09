const express = require('express');
const { param } = require('express-validator');
const fileController = require('../controllers/fileController');
const { requireAuth } = require('../middleware/auth');
const { meetingFileUpload } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.post(
  '/:meetingId/upload',
  uploadLimiter,
  meetingFileUpload.single('file'),
  fileController.uploadMeetingFile
);

router.get('/:meetingId', fileController.listMeetingFiles);

router.get(
  '/:meetingId/:fileId/download',
  [param('fileId').isMongoId().withMessage('Invalid file ID.')],
  handleValidationErrors,
  fileController.downloadMeetingFile
);

router.delete(
  '/:meetingId/:fileId',
  [param('fileId').isMongoId().withMessage('Invalid file ID.')],
  handleValidationErrors,
  fileController.deleteMeetingFile
);

module.exports = router;
