const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    uploaderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploaderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      maxlength: 120,
    },
    storageProvider: {
      type: String,
      enum: ['local', 's3'],
      default: 'local',
    },
    storageKey: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

fileSchema.index({ meetingId: 1, uploadedAt: -1 });

module.exports = mongoose.model('File', fileSchema);
