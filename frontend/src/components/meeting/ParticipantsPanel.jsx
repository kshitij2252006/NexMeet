import { Mic, MicOff, Video, VideoOff, Crown, Hand, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../Avatar';

export default function ParticipantsPanel({
  localUser,
  audioEnabled,
  videoEnabled,
  handRaised,
  hostId,
  remotePeers,
  meetingId,
  onCopyInvite,
}) {
  const [copied, setCopied] = useState(false);

  const peersList = [
    {
      key: 'local',
      userId: localUser?.id,
      username: `${localUser?.username} (You)`,
      profilePicture: localUser?.profilePicture,
      audioEnabled,
      videoEnabled,
      handRaised,
    },
    ...Object.values(remotePeers).map((p) => ({
      key: p.socketId,
      userId: p.userId,
      username: p.username || 'Participant',
      profilePicture: p.profilePicture,
      audioEnabled: p.audioEnabled,
      videoEnabled: p.videoEnabled,
      handRaised: p.handRaised,
    })),
  ];

  const handleCopy = async () => {
    await onCopyInvite();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full p-4 space-y-4 overflow-y-auto">
      <div className="p-3.5 rounded-2xl bg-[#FAF9F6] dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            Meeting ID
          </p>
          <p className="text-xs font-mono text-emerald-700 dark:text-emerald-300 truncate">{meetingId}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shrink-0 transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Invite'}
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
          In Call ({peersList.length})
        </p>

        {peersList.map((p) => (
          <div
            key={p.key}
            className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#FAF9F6] dark:bg-[#0D1424] border border-stone-200 dark:border-white/10"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar src={p.profilePicture} name={p.username} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {p.username}
                  </span>
                  {p.userId === hostId && (
                    <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Host" />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {p.handRaised && <Hand className="w-4 h-4 text-amber-500" />}
              {p.audioEnabled ? (
                <Mic className="w-4 h-4 text-emerald-500" />
              ) : (
                <MicOff className="w-4 h-4 text-rose-500" />
              )}
              {p.videoEnabled ? (
                <Video className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
              ) : (
                <VideoOff className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
