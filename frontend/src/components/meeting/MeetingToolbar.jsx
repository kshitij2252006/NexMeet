import { useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  MessageSquare,
  Users,
  FolderOpen,
  PenTool,
  PhoneOff,
  Hand,
  Smile,
  Power,
} from 'lucide-react';

const REACTION_EMOJIS = ['👍', '👏', '🎉', '❤️', '😂', '🚀'];

export default function MeetingToolbar({
  audioEnabled,
  videoEnabled,
  isScreenSharing,
  handRaised,
  showWhiteboard,
  activeTab,
  sidebarOpen,
  unreadChat,
  participantCount,
  isHost,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onToggleWhiteboard,
  onToggleHand,
  onSendReaction,
  onSelectSidebarTab,
  onLeaveMeeting,
  onEndMeeting,
}) {
  const [showReactions, setShowReactions] = useState(false);

  const btnBase =
    'relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl transition-all border';
  const btnNormal =
    'bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-100 border-stone-200 dark:border-white/10';
  const btnActive =
    'bg-emerald-600 dark:bg-emerald-400 hover:bg-emerald-700 dark:hover:bg-emerald-300 text-white dark:text-slate-950 border-emerald-500 dark:border-emerald-300 shadow-lg shadow-emerald-600/20';
  const btnDanger =
    'bg-rose-600 hover:bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-600/25';

  return (
    <div className="relative z-30 border-t border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-xl px-3 sm:px-6 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Left media controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAudio}
            className={`${btnBase} ${audioEnabled ? btnNormal : btnDanger}`}
            title={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
          >
            {audioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleVideo}
            className={`${btnBase} ${videoEnabled ? btnNormal : btnDanger}`}
            title={videoEnabled ? 'Turn camera off' : 'Turn camera on'}
          >
            {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleScreenShare}
            className={`${btnBase} ${isScreenSharing ? btnActive : btnNormal}`}
            title={isScreenSharing ? 'Stop screen sharing' : 'Share screen'}
          >
            {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleWhiteboard}
            className={`${btnBase} ${showWhiteboard ? btnActive : btnNormal}`}
            title={showWhiteboard ? 'Hide whiteboard' : 'Open collaborative whiteboard'}
          >
            <PenTool className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleHand}
            className={`${btnBase} hidden sm:flex ${
              handRaised
                ? 'bg-amber-500 hover:bg-amber-400 text-navy-950 border-amber-400'
                : btnNormal
            }`}
            title={handRaised ? 'Lower hand' : 'Raise hand'}
          >
            <Hand className="w-5 h-5" />
          </button>

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setShowReactions((s) => !s)}
              className={`${btnBase} ${btnNormal}`}
              title="Send peer-to-peer reaction"
            >
              <Smile className="w-5 h-5" />
            </button>

            {showReactions && (
              <div className="absolute bottom-14 left-0 flex items-center gap-1 p-1.5 rounded-2xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 shadow-2xl animate-fade-in">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onSendReaction(emoji);
                      setShowReactions(false);
                    }}
                    className="w-9 h-9 rounded-xl hover:bg-stone-100 dark:hover:bg-white/10 flex items-center justify-center text-lg transition-transform hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center/Right panel toggles */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSidebarTab('chat')}
            className={`${btnBase} ${sidebarOpen && activeTab === 'chat' ? btnActive : btnNormal}`}
            title="Meeting chat"
          >
            <MessageSquare className="w-5 h-5" />
            {unreadChat > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center">
                {unreadChat > 99 ? '99+' : unreadChat}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSidebarTab('participants')}
            className={`${btnBase} ${
              sidebarOpen && activeTab === 'participants' ? btnActive : btnNormal
            }`}
            title="Participants"
          >
            <Users className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950 text-[10px] font-bold flex items-center justify-center">
              {participantCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSidebarTab('files')}
            className={`${btnBase} ${sidebarOpen && activeTab === 'files' ? btnActive : btnNormal}`}
            title="Shared files"
          >
            <FolderOpen className="w-5 h-5" />
          </button>

          <div className="h-7 w-px bg-stone-200 dark:bg-white/10 mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={onLeaveMeeting}
            className="inline-flex items-center gap-2 px-4 h-11 sm:h-12 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm shadow-lg shadow-rose-600/30 transition-all"
            title="Leave meeting"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onEndMeeting}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 h-12 rounded-2xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/40 text-rose-200 font-semibold text-xs transition-all"
              title="End meeting for all participants"
            >
              <Power className="w-4 h-4" />
              End All
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
