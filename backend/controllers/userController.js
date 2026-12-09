const User = require('../models/User');
const storage = require('../utils/storage');

async function updateProfile(req, res, next) {
  try {
    const { username, bio } = req.body;
    const updates = {};

    if (typeof username === 'string') {
      updates.username = username.trim();
    }
    if (typeof bio === 'string') {
      updates.bio = bio.trim();
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload.' });
    }

    const existingUser = await User.findById(req.user._id).select('+avatarStorage.provider +avatarStorage.key +avatarStorage.mimeType');
    if (existingUser?.avatarStorage?.key) {
      await storage
        .deleteFile({
          storageProvider: existingUser.avatarStorage.provider || 'local',
          storageKey: existingUser.avatarStorage.key,
        })
        .catch(() => {});
    }

    const saved = await storage.saveFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      folder: 'avatars',
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        profilePicture: `/api/users/avatar/${req.user._id.toString()}?v=${Date.now()}`,
        avatarStorage: {
          provider: saved.storageProvider,
          key: saved.storageKey,
          mimeType: req.file.mimetype,
        },
      },
      { new: true }
    );

    res.json({
      message: 'Profile picture updated.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function getAvatar(req, res, next) {
  try {
    const user = await User.findById(req.params.userId).select(
      '+avatarStorage.provider +avatarStorage.key +avatarStorage.mimeType'
    );
    if (!user || !user.avatarStorage || !user.avatarStorage.key) {
      return res.status(404).json({ error: 'Avatar not found.' });
    }

    const stream = await storage.getFileStream({
      storageProvider: user.avatarStorage.provider || 'local',
      storageKey: user.avatarStorage.key,
    });

    res.setHeader('Content-Type', user.avatarStorage.mimeType || 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    stream.pipe(res);
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Avatar not found.' });
    }
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  updateProfile,
  uploadAvatar,
  getAvatar,
  changePassword,
};
