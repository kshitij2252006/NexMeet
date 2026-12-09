const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Meeting = require('../models/Meeting');
const Message = require('../models/Message');
const env = require('../config/env');
const { normalizeMeetingId, isValidMeetingId } = require('../utils/meetingCode');

const MAX_STROKES_PER_ROOM = 2000;

function createMeetingSocketServer(io) {
  // Map<meetingId, { peers: Map<socketId, PeerState>, whiteboardStrokes: Array }>
  const rooms = new Map();

  function getOrCreateRoom(meetingId) {
    if (!rooms.has(meetingId)) {
      rooms.set(meetingId, {
        peers: new Map(),
        whiteboardStrokes: [],
      });
    }
    return rooms.get(meetingId);
  }

  function validateRoomMembership(socket) {
    const meetingId = socket.data.meetingId;
    if (!meetingId) return null;
    const room = rooms.get(meetingId);
    if (!room || !room.peers.has(socket.id)) return null;
    return { meetingId, room };
  }

  async function removeSocketFromRoom(socket) {
    const meetingId = socket.data.meetingId;
    if (!meetingId) return;

    const room = rooms.get(meetingId);
    if (room && room.peers.has(socket.id)) {
      const peer = room.peers.get(socket.id);
      room.peers.delete(socket.id);
      socket.leave(meetingId);

      socket.to(meetingId).emit('peer-left', {
        socketId: socket.id,
        userId: peer.userId,
        username: peer.username,
      });

      const userHasAnotherSocket = Array.from(room.peers.values()).some(
        (p) => p.userId === peer.userId
      );

      if (!userHasAnotherSocket) {
        await Meeting.updateOne(
          { meetingId, 'participants.userId': socket.user._id },
          { $set: { 'participants.$.leftAt': new Date() } }
        ).catch(() => {});
      }

      if (room.peers.size === 0) {
        rooms.delete(meetingId);
      }
    }

    socket.data.meetingId = null;
  }

  // JWT verification on Socket.IO handshake
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.sub);
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (_err) {
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('join-room', async (payload = {}, callback) => {
      try {
        const meetingId = normalizeMeetingId(payload.meetingId);
        if (!isValidMeetingId(meetingId)) {
          const errMsg = 'Invalid meeting ID.';
          if (typeof callback === 'function') callback({ ok: false, error: errMsg });
          return socket.emit('room-error', { error: errMsg });
        }

        const meeting = await Meeting.findOne({ meetingId });
        if (!meeting) {
          const errMsg = 'Meeting not found.';
          if (typeof callback === 'function') callback({ ok: false, error: errMsg });
          return socket.emit('room-error', { error: errMsg });
        }

        if (meeting.status !== 'active') {
          const errMsg = 'This meeting has already ended.';
          if (typeof callback === 'function') callback({ ok: false, error: errMsg });
          return socket.emit('room-error', { error: errMsg });
        }

        const userIdStr = socket.user._id.toString();
        const isParticipant =
          meeting.hostId.toString() === userIdStr ||
          meeting.participants.some((p) => p.userId.toString() === userIdStr);

        if (!isParticipant) {
          const errMsg = 'Access denied. Please join the meeting via the meeting lobby first.';
          if (typeof callback === 'function') callback({ ok: false, error: errMsg });
          return socket.emit('room-error', { error: errMsg });
        }

        // Leave previous room if socket switches rooms
        if (socket.data.meetingId && socket.data.meetingId !== meetingId) {
          await removeSocketFromRoom(socket);
        }

        const room = getOrCreateRoom(meetingId);
        const existingPeers = Array.from(room.peers.values());

        const peerState = {
          socketId: socket.id,
          userId: userIdStr,
          username: socket.user.username,
          profilePicture: socket.user.profilePicture || '',
          role: meeting.hostId.toString() === userIdStr ? 'host' : 'participant',
          audioEnabled: Boolean(payload.audioEnabled),
          videoEnabled: Boolean(payload.videoEnabled),
          screenSharing: false,
          handRaised: false,
        };

        room.peers.set(socket.id, peerState);
        socket.data.meetingId = meetingId;
        socket.join(meetingId);

        const joinedPayload = {
          meetingId,
          selfSocketId: socket.id,
          peers: existingPeers,
          whiteboardStrokes: room.whiteboardStrokes,
        };

        socket.emit('room-joined', joinedPayload);
        socket.to(meetingId).emit('peer-joined', peerState);

        if (typeof callback === 'function') {
          callback({ ok: true, ...joinedPayload });
        }
      } catch (_err) {
        const errMsg = 'Failed to join meeting room.';
        if (typeof callback === 'function') callback({ ok: false, error: errMsg });
        socket.emit('room-error', { error: errMsg });
      }
    });

    socket.on('leave-room', async () => {
      await removeSocketFromRoom(socket);
    });

    // WebRTC Signaling: Offer / Answer / ICE Candidate (strictly scoped to active room members)
    socket.on('webrtc-offer', ({ to, offer } = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !to || !offer || !membership.room.peers.has(to)) return;

      const senderPeer = membership.room.peers.get(socket.id);
      io.to(to).emit('webrtc-offer', {
        from: socket.id,
        peer: senderPeer,
        offer,
      });
    });

    socket.on('webrtc-answer', ({ to, answer } = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !to || !answer || !membership.room.peers.has(to)) return;

      io.to(to).emit('webrtc-answer', {
        from: socket.id,
        answer,
      });
    });

    socket.on('webrtc-ice-candidate', ({ to, candidate } = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !to || !candidate || !membership.room.peers.has(to)) return;

      io.to(to).emit('webrtc-ice-candidate', {
        from: socket.id,
        candidate,
      });
    });

    socket.on('media-state-change', (updates = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership) return;

      const peer = membership.room.peers.get(socket.id);
      if (typeof updates.audioEnabled === 'boolean') {
        peer.audioEnabled = updates.audioEnabled;
      }
      if (typeof updates.videoEnabled === 'boolean') {
        peer.videoEnabled = updates.videoEnabled;
      }
      if (typeof updates.screenSharing === 'boolean') {
        peer.screenSharing = updates.screenSharing;
      }
      if (typeof updates.handRaised === 'boolean') {
        peer.handRaised = updates.handRaised;
      }

      socket.to(membership.meetingId).emit('peer-media-updated', {
        socketId: socket.id,
        userId: peer.userId,
        audioEnabled: peer.audioEnabled,
        videoEnabled: peer.videoEnabled,
        screenSharing: peer.screenSharing,
        handRaised: peer.handRaised,
      });
    });

    socket.on('chat-message', async ({ message } = {}, callback) => {
      try {
        const membership = validateRoomMembership(socket);
        if (!membership) {
          if (typeof callback === 'function') callback({ ok: false, error: 'Not in room.' });
          return;
        }

        if (typeof message !== 'string' || !message.trim()) {
          if (typeof callback === 'function') callback({ ok: false, error: 'Empty message.' });
          return;
        }

        const cleanMessage = message.trim().slice(0, 2000);
        const saved = await Message.create({
          meetingId: membership.meetingId,
          senderId: socket.user._id,
          senderName: socket.user.username,
          message: cleanMessage,
          timestamp: new Date(),
        });

        const payload = {
          id: saved._id.toString(),
          meetingId: saved.meetingId,
          senderId: saved.senderId.toString(),
          senderName: saved.senderName,
          message: saved.message,
          timestamp: saved.timestamp,
        };

        io.to(membership.meetingId).emit('chat-message', payload);
        if (typeof callback === 'function') callback({ ok: true, data: payload });
      } catch (_err) {
        if (typeof callback === 'function') {
          callback({ ok: false, error: 'Failed to send message.' });
        }
      }
    });

    // Collaborative Whiteboard Events
    socket.on('whiteboard-stroke', (stroke) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) {
        return;
      }

      const sanitizedStroke = {
        id: String(stroke.id || `${socket.id}-${Date.now()}`).slice(0, 80),
        userId: socket.user._id.toString(),
        tool: stroke.tool === 'eraser' ? 'eraser' : 'pen',
        color: typeof stroke.color === 'string' ? stroke.color.slice(0, 30) : '#3b82f6',
        size: Math.min(48, Math.max(1, Number(stroke.size) || 3)),
        points: stroke.points.slice(0, 500).map((pt) => ({
          x: Math.max(0, Math.min(1, Number(pt.x) || 0)),
          y: Math.max(0, Math.min(1, Number(pt.y) || 0)),
        })),
      };

      const { whiteboardStrokes } = membership.room;
      const existingIdx = whiteboardStrokes.findIndex((s) => s.id === sanitizedStroke.id);
      if (existingIdx >= 0) {
        whiteboardStrokes[existingIdx] = sanitizedStroke;
      } else {
        whiteboardStrokes.push(sanitizedStroke);
        if (whiteboardStrokes.length > MAX_STROKES_PER_ROOM) {
          whiteboardStrokes.shift();
        }
      }

      socket.to(membership.meetingId).emit('whiteboard-stroke', sanitizedStroke);
    });

    socket.on('whiteboard-draw-batch', (payload = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !payload.strokeId || !Array.isArray(payload.points)) return;

      socket.to(membership.meetingId).emit('whiteboard-draw-batch', {
        strokeId: String(payload.strokeId).slice(0, 80),
        tool: payload.tool === 'eraser' ? 'eraser' : 'pen',
        color: typeof payload.color === 'string' ? payload.color.slice(0, 30) : '#3b82f6',
        size: Math.min(48, Math.max(1, Number(payload.size) || 3)),
        points: payload.points.slice(0, 200).map((pt) => ({
          x: Math.max(0, Math.min(1, Number(pt.x) || 0)),
          y: Math.max(0, Math.min(1, Number(pt.y) || 0)),
        })),
      });
    });

    socket.on('whiteboard-undo', ({ strokeId } = {}) => {
      const membership = validateRoomMembership(socket);
      if (!membership || !strokeId) return;

      const idx = membership.room.whiteboardStrokes.findIndex((s) => s.id === strokeId);
      if (idx !== -1) {
        membership.room.whiteboardStrokes.splice(idx, 1);
      }
      io.to(membership.meetingId).emit('whiteboard-sync', {
        strokes: membership.room.whiteboardStrokes,
      });
    });

    socket.on('whiteboard-clear', () => {
      const membership = validateRoomMembership(socket);
      if (!membership) return;

      membership.room.whiteboardStrokes = [];
      io.to(membership.meetingId).emit('whiteboard-clear', {
        clearedBy: socket.user.username,
      });
    });

    socket.on('disconnect', async () => {
      await removeSocketFromRoom(socket);
    });
  });

  return rooms;
}

module.exports = createMeetingSocketServer;
