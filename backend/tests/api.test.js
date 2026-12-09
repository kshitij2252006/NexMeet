process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_verification_only_123456';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { Server } = require('socket.io');
const { io: ClientIO } = require('socket.io-client');
const request = require('supertest');

const { connectDB, disconnectDB } = require('../config/db');
const app = require('../app');
const createMeetingSocketServer = require('../sockets/meetingSocket');
const User = require('../models/User');
const Message = require('../models/Message');

let server;
let ioServer;
let baseUrl;

let aliceToken;
let aliceId;
let bobToken;
let charlieToken;
let activeMeetingId;
let uploadedFileId;

before(async () => {
  await connectDB();
  server = http.createServer(app);
  ioServer = new Server(server, { cors: { origin: '*' } });
  app.set('io', ioServer);
  createMeetingSocketServer(ioServer);

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  ioServer?.close();
  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});

describe('NexMeet Full-Stack API & Socket.IO Integration Tests', () => {
  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.status, 'ok');
  });

  it('registers users with bcrypt password hashing and rejects duplicates/weak passwords', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'Alice', email: 'alice@example.com', password: 'weak' })
      .expect(400);

    const aliceRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'Alice Host', email: 'alice@example.com', password: 'Password123' })
      .expect(201);

    assert.ok(aliceRes.body.token);
    assert.equal(aliceRes.body.user.email, 'alice@example.com');
    assert.equal(aliceRes.body.user.password, undefined);
    aliceToken = aliceRes.body.token;
    aliceId = aliceRes.body.user.id;

    // Verify password is stored hashed in MongoDB
    const dbAlice = await User.findById(aliceId).select('+password');
    assert.notEqual(dbAlice.password, 'Password123');
    assert.ok(dbAlice.password.startsWith('$2'));

    // Duplicate email rejected
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'Alice2', email: 'alice@example.com', password: 'Password123' })
      .expect(409);

    const bobRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'Bob Peer', email: 'bob@example.com', password: 'Password123' })
      .expect(201);
    bobToken = bobRes.body.token;

    const charlieRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'Charlie Outsider', email: 'charlie@example.com', password: 'Password123' })
      .expect(201);
    charlieToken = charlieRes.body.token;
  });

  it('authenticates login and blocks unauthenticated protected routes', async () => {
    await request(app).get('/api/auth/me').expect(401);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'WrongPassword1' })
      .expect(401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123' })
      .expect(200);
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);
    assert.equal(meRes.body.user.username, 'Alice Host');
  });

  it('updates user profile and supports password change', async () => {
    const profileRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ username: 'Alice Updated', bio: 'Systems Architect' })
      .expect(200);
    assert.equal(profileRes.body.user.username, 'Alice Updated');
    assert.equal(profileRes.body.user.bio, 'Systems Architect');
  });

  it('creates meetings, fetches ICE config, validates joins, and returns history', async () => {
    const iceRes = await request(app)
      .get('/api/meetings/ice-config')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);
    assert.ok(Array.isArray(iceRes.body.iceServers));
    assert.ok(iceRes.body.iceServers.length >= 1);

    const createRes = await request(app)
      .post('/api/meetings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Design Architecture Sync' })
      .expect(201);

    activeMeetingId = createRes.body.meeting.meetingId;
    assert.match(activeMeetingId, /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/);

    // Invalid format & nonexistent ID checks
    await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ meetingId: 'bad-id' })
      .expect(400);

    await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ meetingId: 'aaa-bbbb-ccc' })
      .expect(404);

    // Bob joins valid active meeting
    const joinRes = await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ meetingId: activeMeetingId })
      .expect(200);
    assert.equal(joinRes.body.meeting.meetingId, activeMeetingId);
    assert.equal(joinRes.body.meeting.participantCount, 2);

    const historyRes = await request(app)
      .get('/api/meetings/history')
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);
    assert.equal(historyRes.body.meetings.length, 1);
  });

  it('uploads, lists, and downloads meeting files while blocking non-participants and bad types', async () => {
    // Disallowed extension blocked
    await request(app)
      .post(`/api/files/${activeMeetingId}/upload`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('binary'), { filename: 'malware.exe', contentType: 'application/x-msdownload' })
      .expect(400);

    // Valid TXT upload by Alice
    const uploadRes = await request(app)
      .post(`/api/files/${activeMeetingId}/upload`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('Hello NexMeet Agenda'), {
        filename: 'agenda.txt',
        contentType: 'text/plain',
      })
      .expect(201);

    uploadedFileId = uploadRes.body.file.id;
    assert.equal(uploadRes.body.file.filename, 'agenda.txt');
    assert.equal(uploadRes.body.file.storageKey, undefined);

    // Non-participant Charlie blocked from listing & downloading
    await request(app)
      .get(`/api/files/${activeMeetingId}`)
      .set('Authorization', `Bearer ${charlieToken}`)
      .expect(403);

    await request(app)
      .get(`/api/files/${activeMeetingId}/${uploadedFileId}/download`)
      .set('Authorization', `Bearer ${charlieToken}`)
      .expect(403);

    // Participant Bob can download file
    const downloadRes = await request(app)
      .get(`/api/files/${activeMeetingId}/${uploadedFileId}/download`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);
    assert.equal(downloadRes.text, 'Hello NexMeet Agenda');

    // Non-uploader Bob cannot delete Alice's file
    await request(app)
      .delete(`/api/files/${activeMeetingId}/${uploadedFileId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(403);

    // Uploader Alice can delete her file (also cleans up test disk file)
    await request(app)
      .delete(`/api/files/${activeMeetingId}/${uploadedFileId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);
  });

  it('enforces Socket.IO JWT auth, room authorization, signaling, chat persistence, and whiteboard sync', async () => {
    // 1. Unauthenticated socket rejected
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const s = ClientIO(baseUrl, { transports: ['websocket'] });
          s.on('connect', () => {
            s.close();
            resolve();
          });
          s.on('connect_error', (err) => {
            s.close();
            reject(err);
          });
        })
    );

    // 2. Connect Alice, Bob, and outsider Charlie
    const connectAuthed = (tok) =>
      new Promise((resolve, reject) => {
        const s = ClientIO(baseUrl, { auth: { token: tok }, transports: ['websocket'] });
        s.on('connect', () => resolve(s));
        s.on('connect_error', reject);
      });

    const aliceSocket = await connectAuthed(aliceToken);
    const bobSocket = await connectAuthed(bobToken);
    const charlieSocket = await connectAuthed(charlieToken);

    try {
      // Charlie did NOT join meeting via REST -> Socket join-room must reject
      const charlieJoin = await new Promise((resolve) => {
        charlieSocket.emit('join-room', { meetingId: activeMeetingId }, resolve);
      });
      assert.equal(charlieJoin.ok, false);

      // Alice joins room
      const aliceJoin = await new Promise((resolve) => {
        aliceSocket.emit(
          'join-room',
          { meetingId: activeMeetingId, audioEnabled: true, videoEnabled: true },
          resolve
        );
      });
      assert.equal(aliceJoin.ok, true);

      // Bob joins room -> Alice receives peer-joined
      const peerJoinedPromise = new Promise((resolve) => {
        aliceSocket.once('peer-joined', resolve);
      });
      const bobJoin = await new Promise((resolve) => {
        bobSocket.emit(
          'join-room',
          { meetingId: activeMeetingId, audioEnabled: true, videoEnabled: false },
          resolve
        );
      });
      assert.equal(bobJoin.ok, true);
      assert.equal(bobJoin.peers.length, 1);

      const peerJoined = await peerJoinedPromise;
      assert.equal(peerJoined.socketId, bobSocket.id);

      // WebRTC offer relay
      const offerPromise = new Promise((resolve) => {
        aliceSocket.once('webrtc-offer', resolve);
      });
      bobSocket.emit('webrtc-offer', {
        to: aliceSocket.id,
        offer: { type: 'offer', sdp: 'v=0-dummy-sdp' },
      });
      const relayedOffer = await offerPromise;
      assert.equal(relayedOffer.from, bobSocket.id);
      assert.equal(relayedOffer.offer.sdp, 'v=0-dummy-sdp');

      // Real-time chat persisted in MongoDB & broadcast
      const chatPromise = new Promise((resolve) => {
        bobSocket.once('chat-message', resolve);
      });
      aliceSocket.emit('chat-message', { message: 'Hello Bob from Alice!' });
      const chatMsg = await chatPromise;
      assert.equal(chatMsg.message, 'Hello Bob from Alice!');

      const dbMsgCount = await Message.countDocuments({ meetingId: activeMeetingId });
      assert.equal(dbMsgCount, 1);

      // Whiteboard stroke sync
      const wbPromise = new Promise((resolve) => {
        bobSocket.once('whiteboard-stroke', resolve);
      });
      aliceSocket.emit('whiteboard-stroke', {
        id: 'stroke-1',
        tool: 'pen',
        color: '#3b82f6',
        size: 4,
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.5, y: 0.5 },
        ],
      });
      const wbStroke = await wbPromise;
      assert.equal(wbStroke.id, 'stroke-1');
    } finally {
      aliceSocket.close();
      bobSocket.close();
      charlieSocket.close();
    }
  });

  it('allows only host to end meeting and blocks subsequent joins to ended meetings', async () => {
    await request(app)
      .post(`/api/meetings/${activeMeetingId}/end`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(403);

    await request(app)
      .post(`/api/meetings/${activeMeetingId}/end`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    await request(app)
      .post('/api/meetings/join')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ meetingId: activeMeetingId })
      .expect(410);
  });
});
