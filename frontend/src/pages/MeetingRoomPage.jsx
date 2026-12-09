import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ArrowLeft,
  X,
  MessageSquare,
  Users,
  FolderOpen,
  Sun,
  Moon,
} from 'lucide-react';
import api from '../services/api';
import { createSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import useWebRTC from '../hooks/useWebRTC';
import VideoGrid from '../components/meeting/VideoGrid';
import WhiteboardPanel from '../components/meeting/WhiteboardPanel';
import MeetingToolbar from '../components/meeting/MeetingToolbar';
import ChatPanel from '../components/meeting/ChatPanel';
import ParticipantsPanel from '../components/meeting/ParticipantsPanel';
import FilesPanel from '../components/meeting/FilesPanel';
import { extractMeetingCode } from '../utils/formatters';

export default function MeetingRoomPage() {
  const { meetingId: rawMeetingId } = useParams();
  const meetingId = extractMeetingCode(rawMeetingId);
  const { user, token } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joinError, setJoinError] = useState('');
  const [socket, setSocket] = useState(null);

  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [initialStrokes, setInitialStrokes] = useState([]);

  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');
  const [unreadChat, setUnreadChat] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  // Join meeting via REST API and initialize Socket.IO connection
  useEffect(() => {
    let activeSocket = null;
    let cancelled = false;

    async function join() {
      setLoading(true);
      setJoinError('');
      try {
        const { data } = await api.post('/meetings/join', { meetingId });
        if (cancelled) return;

        setMeeting(data.meeting);
        setMessages(data.messages || []);
        setFiles(data.files || []);

        activeSocket = createSocket(token);
        activeSocket.on('connect_error', (err) => {
          toast.error(`Realtime connection error: ${err.message}`);
        });
        activeSocket.on('room-error', ({ error }) => {
          toast.error(error || 'Meeting room error.');
        });
        activeSocket.on('room-joined', ({ whiteboardStrokes }) => {
          setInitialStrokes(whiteboardStrokes || []);
        });
        activeSocket.on('meeting-ended', ({ endedBy }) => {
          toast.warning(`Meeting was ended by ${endedBy}.`);
          navigate('/dashboard');
        });

        setSocket(activeSocket);
      } catch (err) {
        if (!cancelled) {
          setJoinError(err.response?.data?.error || 'Could not join meeting.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (meetingId && token) {
      join();
    }

    return () => {
      cancelled = true;
      if (activeSocket) {
        activeSocket.disconnect();
      }
    };
  }, [meetingId, navigate, toast, token]);

  // Listen for chat & file events
  useEffect(() => {
    if (!socket) return;

    const handleChatMessage = (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });

      if (!(sidebarOpen && activeTab === 'chat') && msg.senderId !== user?.id) {
        setUnreadChat((c) => c + 1);
        toast.info(`${msg.senderName}: ${msg.message.slice(0, 50)}`);
      }
    };

    const handleFileShared = (fileItem) => {
      setFiles((prev) => {
        if (prev.some((f) => f.id === fileItem.id)) return prev;
        return [fileItem, ...prev];
      });
      if (fileItem.uploaderId !== user?.id) {
        toast.info(`${fileItem.uploaderName} shared "${fileItem.filename}"`);
      }
    };

    const handleFileDeleted = ({ fileId }) => {
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    };

    socket.on('chat-message', handleChatMessage);
    socket.on('file-shared', handleFileShared);
    socket.on('file-deleted', handleFileDeleted);

    return () => {
      socket.off('chat-message', handleChatMessage);
      socket.off('file-shared', handleFileShared);
      socket.off('file-deleted', handleFileDeleted);
    };
  }, [activeTab, sidebarOpen, socket, toast, user?.id]);

  const {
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
  } = useWebRTC({
    socket,
    meetingId: meeting?.meetingId,
    user,
    toast,
  });

  const handleSendChat = useCallback(
    (text) =>
      new Promise((resolve) => {
        if (!socket) return resolve();
        socket.emit('chat-message', { message: text }, (ack) => {
          if (ack && !ack.ok) {
            toast.error(ack.error || 'Message failed to send.');
          }
          resolve();
        });
      }),
    [socket, toast]
  );

  const handleSelectSidebarTab = (tab) => {
    if (sidebarOpen && activeTab === tab) {
      setSidebarOpen(false);
    } else {
      setActiveTab(tab);
      setSidebarOpen(true);
      if (tab === 'chat') {
        setUnreadChat(0);
      }
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/meeting/${meetingId}`);
      setCopiedLink(true);
      toast.success('Meeting invite link copied!');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  const handleLeaveMeeting = () => {
    socket?.emit('leave-room');
    socket?.disconnect();
    navigate('/dashboard');
  };

  const handleEndMeeting = async () => {
    try {
      await api.post(`/meetings/${meetingId}/end`);
      toast.info('Meeting ended for all participants.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to end meeting.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#060911] text-slate-900 dark:text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 animate-spin" />
        <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
          Connecting to encrypted meeting room...
        </p>
      </div>
    );
  }

  if (joinError) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#060911] text-slate-900 dark:text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-[2rem] glass-panel p-7 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold">Unable to Join Meeting</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{joinError}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="btn-primary w-full"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const participantCount = 1 + Object.keys(remotePeers).length;
  const isHost = meeting?.hostId === user?.id;

  return (
    <div className="h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#060911] text-slate-900 dark:text-slate-100 overflow-hidden transition-colors">
      {/* Top Room Header */}
      <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-stone-200 dark:border-white/10 bg-white/90 dark:bg-[#0B111E]/95 backdrop-blur-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse shrink-0" />
          <h1 className="font-display text-sm sm:text-base font-bold truncate">{meeting?.title}</h1>
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/25 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            DTLS-SRTP WebRTC
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <code className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-[#FAF9F6] dark:bg-[#060911] border border-stone-200 dark:border-white/10 font-mono text-xs text-slate-700 dark:text-slate-300">
            {meetingId}
          </code>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 border border-stone-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Copy Link</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full border border-stone-200 dark:border-white/10 bg-white dark:bg-white/[0.05] text-slate-700 dark:text-emerald-400 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Stage + Collapsible Right Sidebar */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {showWhiteboard ? (
            <WhiteboardPanel
              socket={socket}
              userId={user?.id}
              initialStrokes={initialStrokes}
              onClose={() => setShowWhiteboard(false)}
            />
          ) : (
            <VideoGrid
              localUser={user}
              localStream={localStream}
              screenStream={screenStream}
              audioEnabled={audioEnabled}
              videoEnabled={videoEnabled}
              isScreenSharing={isScreenSharing}
              handRaised={handRaised}
              hostId={meeting?.hostId}
              remotePeers={remotePeers}
              reactions={reactions}
            />
          )}
        </div>

        {sidebarOpen && (
          <aside className="fixed inset-y-14 right-0 z-30 w-full sm:w-80 lg:w-96 lg:static border-l border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-xl flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-3 pt-2.5 pb-2 border-b border-stone-200 dark:border-white/10">
              <div className="flex items-center gap-1">
                {[
                  { id: 'chat', label: 'Chat', icon: MessageSquare },
                  { id: 'participants', label: `People (${participantCount})`, icon: Users },
                  { id: 'files', label: `Files (${files.length})`, icon: FolderOpen },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (tab.id === 'chat') setUnreadChat(0);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0">
              {activeTab === 'chat' && (
                <ChatPanel
                  messages={messages}
                  currentUserId={user?.id}
                  onSendMessage={handleSendChat}
                />
              )}

              {activeTab === 'participants' && (
                <ParticipantsPanel
                  localUser={user}
                  audioEnabled={audioEnabled}
                  videoEnabled={videoEnabled}
                  handRaised={handRaised}
                  hostId={meeting?.hostId}
                  remotePeers={remotePeers}
                  meetingId={meetingId}
                  onCopyInvite={handleCopyInvite}
                />
              )}

              {activeTab === 'files' && (
                <FilesPanel
                  meetingId={meetingId}
                  files={files}
                  currentUserId={user?.id}
                  hostId={meeting?.hostId}
                  onFileUploaded={(newFile) =>
                    setFiles((prev) =>
                      prev.some((f) => f.id === newFile.id) ? prev : [newFile, ...prev]
                    )
                  }
                  onFileDeleted={(deletedId) =>
                    setFiles((prev) => prev.filter((f) => f.id !== deletedId))
                  }
                  toast={toast}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Control Dock */}
      <MeetingToolbar
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        isScreenSharing={isScreenSharing}
        handRaised={handRaised}
        showWhiteboard={showWhiteboard}
        activeTab={activeTab}
        sidebarOpen={sidebarOpen}
        unreadChat={unreadChat}
        participantCount={participantCount}
        isHost={isHost}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={isScreenSharing ? stopScreenShare : startScreenShare}
        onToggleWhiteboard={() => setShowWhiteboard((s) => !s)}
        onToggleHand={toggleHandRaise}
        onSendReaction={sendReaction}
        onSelectSidebarTab={handleSelectSidebarTab}
        onLeaveMeeting={handleLeaveMeeting}
        onEndMeeting={handleEndMeeting}
      />
    </div>
  );
}
