const express = require('express');
const { body } = require('express-validator');
const meetingController = require('../controllers/meetingController');
const { requireAuth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/ice-config', meetingController.getIceConfig);
router.get('/history', meetingController.getMyMeetings);

router.post(
  '/',
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Meeting title must be between 1 and 100 characters.'),
  ],
  handleValidationErrors,
  meetingController.createMeeting
);

router.post(
  '/join',
  [body('meetingId').trim().notEmpty().withMessage('Meeting ID or link is required.')],
  handleValidationErrors,
  meetingController.joinMeeting
);

router.get('/:meetingId', meetingController.getMeeting);
router.post('/:meetingId/end', meetingController.endMeeting);

module.exports = router;
