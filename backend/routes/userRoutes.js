const express = require('express');
const { body, param } = require('express-validator');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');
const { avatarUpload } = require('../middleware/upload');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.put(
  '/profile',
  requireAuth,
  [
    body('username')
      .optional()
      .trim()
      .isLength({ min: 2, max: 40 })
      .withMessage('Username must be between 2 and 40 characters.'),
    body('bio')
      .optional()
      .trim()
      .isLength({ max: 240 })
      .withMessage('Bio cannot exceed 240 characters.'),
  ],
  handleValidationErrors,
  userController.updateProfile
);

router.post(
  '/avatar',
  requireAuth,
  avatarUpload.single('avatar'),
  userController.uploadAvatar
);

router.get(
  '/avatar/:userId',
  [param('userId').isMongoId().withMessage('Invalid user ID.')],
  handleValidationErrors,
  userController.getAvatar
);

router.put(
  '/password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be between 8 and 128 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('New password must contain at least one letter.')
      .matches(/[0-9]/)
      .withMessage('New password must contain at least one number.'),
  ],
  handleValidationErrors,
  userController.changePassword
);

module.exports = router;
