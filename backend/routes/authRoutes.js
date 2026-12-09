const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

const passwordRules = body('password')
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters.')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain at least one letter.')
  .matches(/[0-9]/)
  .withMessage('Password must contain at least one number.');

router.post(
  '/register',
  authLimiter,
  [
    body('username')
      .trim()
      .isLength({ min: 2, max: 40 })
      .withMessage('Username must be between 2 and 40 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    passwordRules,
  ],
  handleValidationErrors,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidationErrors,
  authController.login
);

router.get('/me', requireAuth, authController.getMe);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').trim().isEmail().withMessage('Please enter a valid email address.')],
  handleValidationErrors,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('resetCode').trim().notEmpty().withMessage('Reset code is required.'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be between 8 and 128 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('New password must contain at least one letter.')
      .matches(/[0-9]/)
      .withMessage('New password must contain at least one number.'),
  ],
  handleValidationErrors,
  authController.resetPassword
);

module.exports = router;
