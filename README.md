# NexMeet — Real-Time Video, Whiteboard & Team Collaboration

**NexMeet** is a full-stack real-time communication and collaboration platform built with **React 18, Vite, Tailwind CSS, GSAP (ScrollTrigger), Node.js, Express, Socket.IO, MongoDB, Mongoose, and WebRTC**.

Designed around a unified **Clean Light & Airy** / **Dark Neon** studio interface, NexMeet brings peer-to-peer video calling, HD screen spotlighting, multiplayer HTML5 whiteboarding, persistent room chat, and participant-authorized file sharing into a single browser workspace.

---

## Highlights & Features

- **Editorial Landing Experience & Dual Studio Theme**
  - GSAP `ScrollTrigger` storytelling chapters with custom studio imagery and a looping walkthrough reel
  - Interactive hero preview with live stage controls and a drawable mini-whiteboard
  - Persistent Light (`#FAF9F6`) and Dark Neon (`#060911` + emerald/cyan) theme synced across the landing page, auth flows, dashboard, settings, and live meeting room
- **Authentication & Account Security**
  - User registration, sign-in, logout, and two-step password reset flow
  - Passwords hashed with `bcryptjs` (12 salt rounds)
  - Stateless JWT authentication across REST endpoints and Socket.IO handshakes
  - Protected frontend routes and profile management (username, bio, avatar upload via Multer, password update)
- **Dashboard & Meeting Lifecycle**
  - Create instant meetings with unique `xxx-xxxx-xxx` room codes
  - Copy invitation links or join via room code / pasted URL
  - Validation for malformed or ended meetings, plus host `End Meeting` controls and meeting history
- **Multi-User WebRTC Video Calling**
  - Peer-to-peer audio and video streams via `RTCPeerConnection`
  - Authenticated Socket.IO signaling (`webrtc-offer`, `webrtc-answer`, `webrtc-ice-candidate`)
  - Dynamic participant grid with mic/camera status, hand raises, and peer-to-peer emoji reactions via **WebRTC DataChannels**
  - Graceful fallback to audio-only or listen-only mode when media permissions are unavailable
  - Configurable STUN and TURN servers served dynamically from `GET /api/meetings/ice-config`
- **Screen Sharing**
  - Browser Screen Capture API (`getDisplayMedia`) with spotlight stage layout
  - Seamless `RTCRtpSender.replaceTrack` switching and automatic camera restoration on stop
- **Collaborative Whiteboard**
  - HTML5 Canvas with pen, eraser, preset & custom color picker, brush size slider, stroke-based undo/redo, clear board, and PNG export
  - Throttled/batched stroke transmission over Socket.IO with normalized coordinates across screen sizes
- **Persistent Room Chat & Encrypted File Vault**
  - Real-time Socket.IO room chat persisted in MongoDB with unread badges and timestamps
  - Upload and download `PDF`, `DOCX`, `DOC`, `TXT`, `CSV`, `PNG`, `JPG`, `WEBP`, `ZIP`, `PPTX`, and `XLSX` files up to `25 MB`
  - Multer MIME/extension validation, participant-only download authorization, and pluggable local disk or S3-compatible storage

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, GSAP (`ScrollTrigger`), React Router, Lucide React, Axios, Socket.IO Client |
| **Backend** | Node.js, Express.js, Socket.IO, Multer, Express Validator |
| **Database** | MongoDB, Mongoose (+ `mongodb-memory-server` option for local dev/testing) |
| **Real-Time Media** | WebRTC (`RTCPeerConnection`, `getUserMedia`, `getDisplayMedia`, `RTCDataChannel`) |
| **Security** | JWT, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, NoSQL sanitization, TLS/HTTPS support |
| **Cloud Storage (Optional)** | AWS SDK S3 Client (`@aws-sdk/client-s3`) |

---

## Project Structure

```text
NexMeet/
├── backend/
│   ├── config/
│   │   ├── db.js               # MongoDB / Mongoose connection (+ optional in-memory mode)
│   │   └── env.js              # Centralized environment configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── fileController.js
│   │   ├── meetingController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js             # JWT verification & signing
│   │   ├── rateLimiter.js      # Auth, API, and upload rate limiters
│   │   ├── upload.js           # Multer upload filters & size limits
│   │   └── validate.js         # Input validation & NoSQL operator sanitization
│   ├── models/
│   │   ├── File.js
│   │   ├── Meeting.js
│   │   ├── Message.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── fileRoutes.js
│   │   ├── meetingRoutes.js
│   │   └── userRoutes.js
│   ├── sockets/
│   │   └── meetingSocket.js    # Authenticated Socket.IO signaling, chat, whiteboard
│   ├── tests/
│   │   └── api.test.js         # Integration tests (REST + MongoDB + Socket.IO)
│   ├── utils/
│   │   ├── meetingCode.js
│   │   └── storage.js          # Local & S3-compatible storage abstraction
│   ├── uploads/                # Runtime uploads directory (contents gitignored)
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── images/             # Studio editorial imagery
│   │   └── videos/             # Looping studio walkthrough reel
│   ├── src/
│   │   ├── components/
│   │   │   ├── landing/
│   │   │   │   ├── BentoShowcaseSection.jsx
│   │   │   │   ├── HeroStudioPreview.jsx
│   │   │   │   ├── StorytellingChapters.jsx
│   │   │   │   └── WorkflowSection.jsx
│   │   │   ├── meeting/
│   │   │   │   ├── ChatPanel.jsx
│   │   │   │   ├── FilesPanel.jsx
│   │   │   │   ├── MeetingToolbar.jsx
│   │   │   │   ├── ParticipantsPanel.jsx
│   │   │   │   ├── VideoGrid.jsx
│   │   │   │   └── WhiteboardPanel.jsx
│   │   │   ├── Avatar.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── ThemeContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── hooks/
│   │   │   └── useWebRTC.js
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MeetingRoomPage.jsx
│   │   │   ├── ProfileSettingsPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── socket.js
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+
- **npm** v9+
- **MongoDB** (local MongoDB Community Server or a MongoDB Atlas URI)

---

## Quick Start (Local Development)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/kshitij2252006/NexMeet.git
cd NexMeet

# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Update `backend/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/nexmeet
USE_IN_MEMORY_DB=false
JWT_SECRET=<paste_generated_secret_here>
JWT_EXPIRES_IN=7d
STORAGE_PROVIDER=local
MAX_FILE_SIZE_MB=25
STUN_SERVERS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
```

> **Tip:** If you do not have MongoDB installed locally, set `USE_IN_MEMORY_DB=true` in `backend/.env` for ephemeral local testing (data resets when the server stops).

*(Optional)* Copy `frontend/.env.example` to `frontend/.env` if your backend runs on a non-default origin; in local development Vite proxies `/api` and `/socket.io` to `http://localhost:5000`.

### 3. Start Backend & Frontend

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API & Realtime Overview

| Area | Endpoints / Events |
| --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| **Users** | `PUT /api/users/profile`, `POST /api/users/avatar`, `PUT /api/users/password` |
| **Meetings** | `POST /api/meetings`, `POST /api/meetings/join`, `GET /api/meetings/history`, `POST /api/meetings/:meetingId/end`, `GET /api/meetings/ice-config` |
| **Files** | `POST /api/files/:meetingId/upload`, `GET /api/files/:meetingId/:fileId/download`, `DELETE /api/files/:meetingId/:fileId` |
| **Socket.IO** | `join-room`, `leave-room`, `webrtc-offer`, `webrtc-answer`, `webrtc-ice-candidate`, `chat-message`, `whiteboard-draw-batch`, `whiteboard-stroke`, `whiteboard-undo`, `whiteboard-clear`, `meeting-ended` |

---

## Testing & Production Build

```bash
# Backend integration tests (REST + MongoDB + Socket.IO)
cd backend
npm test

# Frontend production bundle
cd frontend
npm run build
```

---

## Production Deployment Checklist

1. **HTTPS / TLS Required:** Browser `getUserMedia` and `getDisplayMedia` require HTTPS in production (`localhost` works in dev). Terminate TLS via Nginx, Caddy, Cloudflare, or your cloud load balancer, or configure `TLS_CERT_PATH` and `TLS_KEY_PATH`.
2. **Environment & Database:** Set `NODE_ENV=production`, `USE_IN_MEMORY_DB=false`, a strong random `JWT_SECRET`, `CLIENT_URL`, and a persistent `MONGODB_URI`.
3. **TURN Relay for Strict NATs:** Configure `TURN_URL`, `TURN_USERNAME`, and `TURN_CREDENTIAL` in `backend/.env` for reliable peer connections across corporate firewalls.
4. **Object Storage:** Set `STORAGE_PROVIDER=s3` with `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (and optional `S3_ENDPOINT` for R2/MinIO/Spaces).
5. **Frontend Hosting:** Deploy `frontend/dist/` with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your backend domain.
