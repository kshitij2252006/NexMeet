const Meeting = require('../models/Meeting');
const File = require('../models/File');
const storage = require('../utils/storage');
const { normalizeMeetingId } = require('../utils/meetingCode');

async function verifyMeetingParticipant(meetingId, userId) {
  const meeting = await Meeting.findOne({ meetingId });
  if (!meeting) {
    return { error: 'Meeting not found.', status: 404 };
  }

  const userIdStr = userId.toString();
  const isParticipant =
    meeting.hostId.toString() === userIdStr ||
    meeting.participants.some((p) => p.userId.toString() === userIdStr);

  if (!isParticipant) {
    return {
      error: 'Access denied. Only meeting participants can access shared files.',
      status: 403,
    };
  }

  return { meeting };
}

function serializeFile(fileDoc) {
  return {
    id: fileDoc._id.toString(),
    meetingId: fileDoc.meetingId,
    uploaderId: fileDoc.uploaderId.toString(),
    uploaderName: fileDoc.uploaderName,
    filename: fileDoc.filename,
    mimeType: fileDoc.mimeType,
    fileSize: fileDoc.fileSize,
    uploadedAt: fileDoc.uploadedAt,
  };
}

async function uploadMeetingFile(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const check = await verifyMeetingParticipant(meetingId, req.user._id);
    if (check.error) {
      return res.status(check.status).json({ error: check.error });
    }
    if (check.meeting.status !== 'active') {
      return res.status(410).json({ error: 'Cannot upload files to an ended meeting.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const saved = await storage.saveFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      folder: 'meetings',
    });

    const fileRecord = await File.create({
      meetingId,
      uploaderId: req.user._id,
      uploaderName: req.user.username,
      filename: saved.sanitizedName,
      mimeType: req.file.mimetype,
      storageProvider: saved.storageProvider,
      storageKey: saved.storageKey,
      fileSize: req.file.size,
      uploadedAt: new Date(),
    });

    const payload = serializeFile(fileRecord);
    const io = req.app.get('io');
    if (io) {
      io.to(meetingId).emit('file-shared', payload);
    }

    res.status(201).json({
      message: 'File uploaded successfully.',
      file: payload,
    });
  } catch (err) {
    next(err);
  }
}

async function listMeetingFiles(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const check = await verifyMeetingParticipant(meetingId, req.user._id);
    if (check.error) {
      return res.status(check.status).json({ error: check.error });
    }

    const files = await File.find({ meetingId }).sort({ uploadedAt: -1 }).limit(100);
    res.json({ files: files.map(serializeFile) });
  } catch (err) {
    next(err);
  }
}

async function downloadMeetingFile(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const check = await verifyMeetingParticipant(meetingId, req.user._id);
    if (check.error) {
      return res.status(check.status).json({ error: check.error });
    }

    const fileDoc = await File.findOne({ _id: req.params.fileId, meetingId });
    if (!fileDoc) {
      return res.status(404).json({ error: 'File not found in this meeting.' });
    }

    const stream = await storage.getFileStream({
      storageProvider: fileDoc.storageProvider,
      storageKey: fileDoc.storageKey,
    });

    const safeFilename = encodeURIComponent(fileDoc.filename).replace(/['()]/g, escape);
    res.setHeader('Content-Type', fileDoc.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileDoc.filename.replace(/"/g, '')}"; filename*=UTF-8''${safeFilename}`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    stream.pipe(res);
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'File content not found on storage.' });
    }
    next(err);
  }
}

async function deleteMeetingFile(req, res, next) {
  try {
    const meetingId = normalizeMeetingId(req.params.meetingId);
    const check = await verifyMeetingParticipant(meetingId, req.user._id);
    if (check.error) {
      return res.status(check.status).json({ error: check.error });
    }

    const fileDoc = await File.findOne({ _id: req.params.fileId, meetingId });
    if (!fileDoc) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const userIdStr = req.user._id.toString();
    const isUploader = fileDoc.uploaderId.toString() === userIdStr;
    const isHost = check.meeting.hostId.toString() === userIdStr;
    if (!isUploader && !isHost) {
      return res.status(403).json({ error: 'Only the uploader or host can delete this file.' });
    }

    await storage
      .deleteFile({
        storageProvider: fileDoc.storageProvider,
        storageKey: fileDoc.storageKey,
      })
      .catch(() => {});

    await fileDoc.deleteOne();

    const io = req.app.get('io');
    if (io) {
      io.to(meetingId).emit('file-deleted', { fileId: req.params.fileId, meetingId });
    }

    res.json({ message: 'File deleted successfully.', fileId: req.params.fileId });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadMeetingFile,
  listMeetingFiles,
  downloadMeetingFile,
  deleteMeetingFile,
};
