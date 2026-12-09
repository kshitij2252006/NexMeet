const Meeting = require('../models/Meeting');
const Message = require('../models/Message');
const File = require('../models/File');
const env = require('../config/env');
const {
  generateMeetingId,
  normalizeMeetingId,
  isValidMeetingId,
} = require('../utils/meetingCode');

function serializeMeeting(meeting) {
  const hostObj =
    meeting.hostId && typeof meeting.hostId === 'object' && meeting.hostId.username
      ? {
          id: meeting.hostId._id.toString(),
          username: meeting.hostId.username,
          profilePicture: meeting.hostId.profilePicture || '',
        }
      : { id: meeting.hostId?.toString() || '' };

  return {
    id: meeting._id.toString(),
    meetingId: meeting.meetingId,
    title: meeting.title,
    host: hostObj,
    hostId: hostObj.id,
    status: meeting.status,
    participantCount: Array.isArray(meeting.participants) ? meeting.participants.length : 0,
    participants: (meeting.participants || []).map((p) => ({
      userId: p.userId?._id ? p.userId._id.toString() : p.userId?.toString(),
      username: p.userId?.username || undefined,
      profilePicture: p.userId?.profilePicture || '',
      role: p.role,
      joinedAt: p.joinedAt,
      leftAt: p.leftAt,
    })),
    createdAt: meeting.createdAt,
    endedAt: meeting.endedAt,
  };
}

async function getIceConfig(_req, res) {
  const iceServers = env.webrtc.stunServers.map((url) => ({ urls: url }));

  if (env.webrtc.turnUrl) {
    const turnConfig = { urls: env.webrtc.turnUrl };
    if (env.webrtc.turnUsername) turnConfig.username = env.webrtc.turnUsername;
    if (env.webrtc.turnCredential) turnConfig.credential = env.webrtc.turnCredential;
    iceServers.push(turnConfig);
  }

  res.json({ iceServers });
}

async function createMeeting(req, res, next) {
  try {
    const title = req.body?.title?.trim() || `${req.user.username}'s Meeting`;

    let meetingId = generateMeetingId();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const exists = await Meeting.exists({ meetingId });
      if (!exists) break;
      meetingId = generateMeetingId();
    }

    const meeting = await Meeting.create({
      meetingId,
      title,
      hostId: req.user._id,
      participants: [
        {
          userId: req.user._id,
          role: 'host',
          joinedAt: new Date(),
        },
      ],
      status: 'active',
    });

    await meeting.populate('hostId', 'username profilePicture');
    await meeting.populate('participants.userId', 'username profilePicture');

    res.status(201).json({
      message: 'Meeting created successfully.',
      meeting: serializeMeeting(meeting),
    });
  } catch (err) {
    next(err);
  }
}

async function joinMeeting(req, res, next) {
  try {
    const rawId = req.body.meetingId || req.params.meetingId;
    const meetingId = normalizeMeetingId(rawId);

    if (!isValidMeetingId(meetingId)) {
      return res.status(400).json({
        error: 'Invalid meeting ID format. Expected format like abc-defg-hij.',
      });
    }

    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({
        error: 'Meeting not found. Please check the meeting ID or link.',
      });
    }

    if (meeting.status === 'ended') {
      return res.status(410).json({
        error: 'This meeting has already ended.',
      });
    }

    const userIdStr = req.user._id.toString();
    const existingParticipant = meeting.participants.find(
      (p) => p.userId.toString() === userIdStr
    );

    if (existingParticipant) {
      existingParticipant.leftAt = null;
    } else {
      meeting.participants.push({
        userId: req.user._id,
        role: meeting.hostId.toString() === userIdStr ? 'host' : 'participant',
        joinedAt: new Date(),
      });
    }

    await meeting.save();
    await meeting.populate('hostId', 'username profilePicture');
    await meeting.populate('participants.userId', 'username profilePicture');

    const [messages, files] = await Promise.all([
      Message.find({ meetingId }).sort({ timestamp: 1 }).limit(200).lean(),
      File.find({ meetingId }).sort({ uploadedAt: -1 }).limit(100).lean(),
    ]);

    res.json({
      message: 'Joined meeting successfully.',
      meeting: serializeMeeting(meeting),
      messages: messages.map((m) => ({
        id: m._id.toString(),
        meetingId: m.meetingId,
        senderId: m.senderId.toString(),
        senderName: m.senderName,
        message: m.message,
        timestamp: m.timestamp,
      })),
      files: files.map((f) => ({
        id: f._id.toString(),
        meetingId: f.meetingId,
        uploaderId: f.uploaderId.toString(),
        uploaderName: f.uploaderName,
        filename: f.filename,
        mimeType: f.mimeType,
        fileSize: f.fileSize,
        uploadedAt: f.uploadedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function getMeeting(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const meeting = await Meeting.findOne({ meetingId })
      .populate('hostId', 'username profilePicture')
      .populate('participants.userId', 'username profilePicture');

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found.' });
    }

    const userIdStr = req.user._id.toString();
    const isParticipant =
      meeting.hostId._id.toString() === userIdStr ||
      meeting.participants.some((p) => p.userId?._id?.toString() === userIdStr);

    if (!isParticipant) {
      return res.status(403).json({
        error: 'You are not authorized to view this meeting. Join the meeting first.',
      });
    }

    res.json({ meeting: serializeMeeting(meeting) });
  } catch (err) {
    next(err);
  }
}

async function getMyMeetings(req, res, next) {
  try {
    const meetings = await Meeting.find({
      $or: [{ hostId: req.user._id }, { 'participants.userId': req.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('hostId', 'username profilePicture')
      .lean();

    res.json({
      meetings: meetings.map((m) => ({
        id: m._id.toString(),
        meetingId: m.meetingId,
        title: m.title,
        hostId: m.hostId?._id?.toString() || m.hostId?.toString(),
        hostName: m.hostId?.username || 'Host',
        status: m.status,
        participantCount: Array.isArray(m.participants) ? m.participants.length : 0,
        createdAt: m.createdAt,
        endedAt: m.endedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function endMeeting(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found.' });
    }

    if (meeting.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the meeting host can end the meeting.' });
    }

    if (meeting.status === 'ended') {
      return res.json({ message: 'Meeting was already ended.', meetingId });
    }

    meeting.status = 'ended';
    meeting.endedAt = new Date();
    await meeting.save();

    const io = req.app.get('io');
    if (io) {
      io.to(meetingId).emit('meeting-ended', {
        meetingId,
        endedBy: req.user.username,
        endedAt: meeting.endedAt,
      });
    }

    res.json({
      message: 'Meeting ended successfully.',
      meetingId,
      endedAt: meeting.endedAt,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getIceConfig,
  createMeeting,
  joinMeeting,
  getMeeting,
  getMyMeetings,
  endMeeting,
};
