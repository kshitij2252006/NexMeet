const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    message: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

messageSchema.index({ meetingId: 1, timestamp: 1 });

module.exports = mongoose.model('Message', messageSchema);
