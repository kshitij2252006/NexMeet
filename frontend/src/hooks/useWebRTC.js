import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

const FALLBACK_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function useWebRTC({ socket, meetingId, user, toast }) {
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [remotePeers, setRemotePeers] = useState({});
  const [reactions, setReactions] = useState([]);
  const [mediaReady, setMediaReady] = useState(false);

  const localStreamRef = useRef(null);
  const cameraTrackRef = useRef(null);
  const screenStreamRef = useRef(null);
  const iceServersRef = useRef(FALLBACK_ICE_SERVERS);
  const peersRef = useRef(new Map()); // socketId -> { pc, dataChannel, pendingCandidates, makingOffer, ignoreOffer, polite }
  const selfSocketIdRef = useRef(null);

  const addReactionBubble = useCallback((reaction) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setReactions((prev) => [...prev.slice(-12), { ...reaction, id }]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 3200);
  }, []);

  const setupDataChannel = useCallback(
    (channel) => {
      channel.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'reaction' && msg.emoji) {
            addReactionBubble({
              emoji: msg.emoji,
              username: msg.username || 'Participant',
              userId: msg.userId,
            });
          }
        } catch {
          // Ignore malformed DataChannel payloads
        }
      };
    },
    [addReactionBubble]
  );

  const cleanupPeer = useCallback((socketId) => {
    const entry = peersRef.current.get(socketId);
    if (entry) {
      try {
        entry.dataChannel?.close();
      } catch {}
      try {
        entry.pc.onicecandidate = null;
        entry.pc.ontrack = null;
        entry.pc.onnegotiationneeded = null;
        entry.pc.onconnectionstatechange = null;
        entry.pc.close();
      } catch {}
      peersRef.current.delete(socketId);
    }

    setRemotePeers((prev) => {
      if (!prev[socketId]) return prev;
      const next = { ...prev };
      delete next[socketId];
      return next;
    });
  }, []);

  const getActiveVideoTrack = useCallback(() => {
    if (screenStreamRef.current) {
      const sTrack = screenStreamRef.current.getVideoTracks()[0];
      if (sTrack && sTrack.readyState === 'live') return sTrack;
    }
    if (cameraTrackRef.current && cameraTrackRef.current.readyState === 'live') {
      return cameraTrackRef.current;
    }
    return null;
  }, []);

  const createPeerConnection = useCallback(
    (remoteSocketId, peerMeta, isInitiator) => {
      if (peersRef.current.has(remoteSocketId)) {
        return peersRef.current.get(remoteSocketId);
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
      });

      const polite = selfSocketIdRef.current
        ? selfSocketIdRef.current < remoteSocketId
        : !isInitiator;

      const entry = {
        pc,
        dataChannel: null,
        pendingCandidates: [],
        makingOffer: false,
        ignoreOffer: false,
        polite,
      };
      peersRef.current.set(remoteSocketId, entry);

      // Attach local audio & active video/screen tracks
      const stream = localStreamRef.current;
      if (stream) {
        stream.getAudioTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      const activeVideo = getActiveVideoTrack();
      if (activeVideo) {
        const targetStream = screenStreamRef.current || stream;
        pc.addTrack(activeVideo, targetStream);
      }

      if (isInitiator) {
        const dc = pc.createDataChannel('nexmeet-data');
        entry.dataChannel = dc;
        setupDataChannel(dc);
      } else {
        pc.ondatachannel = (event) => {
          entry.dataChannel = event.channel;
          setupDataChannel(event.channel);
        };
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('webrtc-ice-candidate', {
            to: remoteSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const [inboundStream] = event.streams;
        setRemotePeers((prev) => {
          const existing = prev[remoteSocketId] || peerMeta || { socketId: remoteSocketId };
          const streamToUse = inboundStream || existing.stream || new MediaStream();
          if (!inboundStream && event.track) {
            streamToUse.addTrack(event.track);
          }
          return {
            ...prev,
            [remoteSocketId]: {
              ...existing,
              stream: streamToUse,
              connectionState: pc.connectionState,
            },
          };
        });
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setRemotePeers((prev) => {
          if (!prev[remoteSocketId]) return prev;
          return {
            ...prev,
            [remoteSocketId]: {
              ...prev[remoteSocketId],
              connectionState: state,
            },
          };
        });

        if (state === 'failed') {
          pc.restartIce?.();
        }
      };

      pc.onnegotiationneeded = async () => {
        try {
          entry.makingOffer = true;
          await pc.setLocalDescription();
          socket?.emit('webrtc-offer', {
            to: remoteSocketId,
            offer: pc.localDescription,
          });
        } catch (err) {
          console.error('[webrtc] negotiation error:', err);
        } finally {
          entry.makingOffer = false;
        }
      };

      setRemotePeers((prev) => ({
        ...prev,
        [remoteSocketId]: {
          ...(prev[remoteSocketId] || {}),
          ...peerMeta,
          socketId: remoteSocketId,
          connectionState: pc.connectionState,
        },
      }));

      return entry;
    },
    [getActiveVideoTrack, setupDataChannel, socket]
  );

  // Acquire ICE config and local camera/microphone
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const { data } = await api.get('/meetings/ice-config');
        if (Array.isArray(data.iceServers) && data.iceServers.length > 0) {
          iceServersRef.current = data.iceServers;
        }
      } catch {
        iceServersRef.current = FALLBACK_ICE_SERVERS;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        cameraTrackRef.current = stream.getVideoTracks()[0] || null;
        setLocalStream(stream);
        setAudioEnabled(Boolean(stream.getAudioTracks()[0]?.enabled));
        setVideoEnabled(Boolean(stream.getVideoTracks()[0]?.enabled));
      } catch {
        // Fallback to audio-only if camera is unavailable/blocked
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          if (cancelled) {
            audioStream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = audioStream;
          cameraTrackRef.current = null;
          setLocalStream(audioStream);
          setAudioEnabled(true);
          setVideoEnabled(false);
          toast?.warning('Camera unavailable. Joined with microphone only.');
        } catch {
          // Receive-only fallback
          if (cancelled) return;
          const empty = new MediaStream();
          localStreamRef.current = empty;
          cameraTrackRef.current = null;
          setLocalStream(empty);
          setAudioEnabled(false);
          setVideoEnabled(false);
          toast?.warning('Camera and microphone permissions were denied. Joined in listen-only mode.');
        }
      } finally {
        if (!cancelled) {
          setMediaReady(true);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      peersRef.current.forEach((_val, sid) => cleanupPeer(sid));
    };
  }, [cleanupPeer, toast]);

  // Socket signaling lifecycle
  useEffect(() => {
    if (!socket || !mediaReady || !meetingId) return;

    const handleRoomJoined = async ({ selfSocketId, peers }) => {
      selfSocketIdRef.current = selfSocketId;
      for (const peer of peers || []) {
        const entry = createPeerConnection(peer.socketId, peer, true);
        try {
          entry.makingOffer = true;
          const offer = await entry.pc.createOffer();
          await entry.pc.setLocalDescription(offer);
          socket.emit('webrtc-offer', {
            to: peer.socketId,
            offer: entry.pc.localDescription,
          });
        } catch (err) {
          console.error('[webrtc] initial offer error:', err);
        } finally {
          entry.makingOffer = false;
        }
      }
    };

    const handlePeerJoined = (peer) => {
      setRemotePeers((prev) => ({
        ...prev,
        [peer.socketId]: {
          ...(prev[peer.socketId] || {}),
          ...peer,
        },
      }));
    };

    const handleOffer = async ({ from, peer, offer }) => {
      const entry = createPeerConnection(from, peer || { socketId: from }, false);
      const { pc } = entry;

      const offerCollision =
        offer.type === 'offer' && (entry.makingOffer || pc.signalingState !== 'stable');
      entry.ignoreOffer = !entry.polite && offerCollision;
      if (entry.ignoreOffer) return;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        while (entry.pendingCandidates.length > 0) {
          const candidate = entry.pendingCandidates.shift();
          await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', {
          to: from,
          answer: pc.localDescription,
        });
      } catch (err) {
        console.error('[webrtc] handleOffer error:', err);
      }
    };

    const handleAnswer = async ({ from, answer }) => {
      const entry = peersRef.current.get(from);
      if (!entry) return;
      try {
        if (entry.pc.signalingState !== 'stable') {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
          while (entry.pendingCandidates.length > 0) {
            const candidate = entry.pendingCandidates.shift();
            await entry.pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
          }
        }
      } catch (err) {
        console.error('[webrtc] handleAnswer error:', err);
      }
    };

    const handleIceCandidate = async ({ from, candidate }) => {
      const entry = peersRef.current.get(from);
      if (!entry || !candidate) return;
      try {
        if (entry.pc.remoteDescription && entry.pc.remoteDescription.type) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          entry.pendingCandidates.push(candidate);
        }
      } catch (err) {
        if (!entry.ignoreOffer) {
          console.error('[webrtc] addIceCandidate error:', err);
        }
      }
    };

    const handlePeerMediaUpdated = (payload) => {
      setRemotePeers((prev) => {
        if (!prev[payload.socketId]) return prev;
        return {
          ...prev,
          [payload.socketId]: {
            ...prev[payload.socketId],
            audioEnabled: payload.audioEnabled,
            videoEnabled: payload.videoEnabled,
            screenSharing: payload.screenSharing,
            handRaised: payload.handRaised,
          },
        };
      });
    };

    const handlePeerLeft = ({ socketId }) => {
      cleanupPeer(socketId);
    };

    socket.on('room-joined', handleRoomJoined);
    socket.on('peer-joined', handlePeerJoined);
    socket.on('webrtc-offer', handleOffer);
    socket.on('webrtc-answer', handleAnswer);
    socket.on('webrtc-ice-candidate', handleIceCandidate);
    socket.on('peer-media-updated', handlePeerMediaUpdated);
    socket.on('peer-left', handlePeerLeft);

    socket.emit('join-room', {
      meetingId,
      audioEnabled: Boolean(localStreamRef.current?.getAudioTracks()[0]?.enabled),
      videoEnabled: Boolean(localStreamRef.current?.getVideoTracks()[0]?.enabled),
    });

    return () => {
      socket.off('room-joined', handleRoomJoined);
      socket.off('peer-joined', handlePeerJoined);
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-ice-candidate', handleIceCandidate);
      socket.off('peer-media-updated', handlePeerMediaUpdated);
      socket.off('peer-left', handlePeerLeft);
      socket.emit('leave-room');
    };
  }, [cleanupPeer, createPeerConnection, mediaReady, meetingId, socket]);

  const toggleAudio = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    if (tracks.length === 0) {
      toast?.error('No microphone device detected.');
      return;
    }
    const next = !audioEnabled;
    tracks.forEach((t) => {
      t.enabled = next;
    });
    setAudioEnabled(next);
    socket?.emit('media-state-change', { audioEnabled: next });
  }, [audioEnabled, socket, toast]);

  const toggleVideo = useCallback(async () => {
    if (!cameraTrackRef.current) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        const newTrack = camStream.getVideoTracks()[0];
        if (!newTrack) return;
        cameraTrackRef.current = newTrack;
        localStreamRef.current?.addTrack(newTrack);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));

        if (!screenStreamRef.current) {
          peersRef.current.forEach(({ pc }) => {
            const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
            if (videoSender) {
              videoSender.replaceTrack(newTrack);
            } else {
              pc.addTrack(newTrack, localStreamRef.current);
            }
          });
        }
        setVideoEnabled(true);
        socket?.emit('media-state-change', { videoEnabled: true });
        return;
      } catch {
        toast?.error('Unable to access camera.');
        return;
      }
    }

    const next = !videoEnabled;
    cameraTrackRef.current.enabled = next;
    setVideoEnabled(next);
    socket?.emit('media-state-change', { videoEnabled: next });
  }, [socket, toast, videoEnabled]);

  const stopScreenShare = useCallback(async () => {
    if (!screenStreamRef.current) return;

    screenStreamRef.current.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setScreenStream(null);
    setIsScreenSharing(false);

    const camTrack = cameraTrackRef.current;
    for (const { pc } of peersRef.current.values()) {
      const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (videoSender) {
        await videoSender.replaceTrack(camTrack || null).catch(() => {});
      }
    }

    socket?.emit('media-state-change', { screenSharing: false });
  }, [socket]);

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast?.error('Screen sharing is not supported in this browser.');
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      screenStreamRef.current = displayStream;
      setScreenStream(displayStream);
      setIsScreenSharing(true);

      screenTrack.onended = () => {
        stopScreenShare();
      };

      for (const { pc } of peersRef.current.values()) {
        const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(screenTrack);
        } else {
          pc.addTrack(screenTrack, displayStream);
        }
      }

      socket?.emit('media-state-change', { screenSharing: true });
      toast?.info('Screen sharing started.');
    } catch (err) {
      if (err.name !== 'AbortError' && err.name !== 'NotAllowedError') {
        toast?.error('Failed to start screen sharing.');
      }
    }
  }, [socket, stopScreenShare, toast]);

  const toggleHandRaise = useCallback(() => {
    const next = !handRaised;
    setHandRaised(next);
    socket?.emit('media-state-change', { handRaised: next });
  }, [handRaised, socket]);

  const sendReaction = useCallback(
    (emoji) => {
      const payload = {
        type: 'reaction',
        emoji,
        username: user?.username || 'You',
        userId: user?.id,
      };
      addReactionBubble(payload);
      peersRef.current.forEach(({ dataChannel }) => {
        if (dataChannel && dataChannel.readyState === 'open') {
          dataChannel.send(JSON.stringify(payload));
        }
      });
    },
    [addReactionBubble, user]
  );

  return {
    localStream,
    screenStream,
    audioEnabled,
    videoEnabled,
    isScreenSharing,
    handRaised,
    remotePeers,
    reactions,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    toggleHandRaise,
    sendReaction,
  };
}
