const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const env = require('../config/env');

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await User.create({
      username: username.trim(),
      email: normalizedEmail,
      password,
    });

    const token = signToken(user._id.toString());
    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user._id.toString());
    res.json({
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

async function forgotPassword(req, res, next) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMessage =
      'If an account with that email exists, a password reset code has been generated.';

    if (!user) {
      return res.json({ message: genericMessage });
    }

    const rawResetCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const hashedToken = crypto.createHash('sha256').update(rawResetCode).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const payload = { message: genericMessage };
    // Only surface reset code directly in local development when no email provider is configured
    if (env.nodeEnv === 'development') {
      payload.devResetCode = rawResetCode;
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, resetCode, newPassword } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const hashedToken = crypto
      .createHash('sha256')
      .update(String(resetCode).trim().toUpperCase())
      .digest('hex');

    const user = await User.findOne({
      email: normalizedEmail,
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires +password');

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
};
