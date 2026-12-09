import { useEffect, useRef } from 'react';
import { Mic, MicOff, VideoOff, Hand, Crown, MonitorUp } from 'lucide-react';
import Avatar from '../Avatar';

function VideoTile({
  stream,
  username,
  profilePicture,
  audioEnabled,
  videoEnabled,
  screenSharing,
  handRaised,
  isHost,
  isLocal,
  muted,
  large = false,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream && el.srcObject !== stream) {
      el.srcObject = stream;
    }
  }, [stream]);

  const hasLiveVideo =
    stream &&
    stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled) &&
    (videoEnabled || screenSharing);

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 shadow-sm flex items-center justify-center group ${
        large ? 'h-full min-h-[280px] sm:min-h-[380px]' : 'aspect-video w-full h-full min-h-[170px]'
      }`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`w-full h-full ${screenSharing ? 'object-contain bg-black' : 'object-cover'} ${
          isLocal && !screenSharing ? 'scale-x-[-1]' : ''
        } ${hasLiveVideo ? 'opacity-100' : 'opacity-0 absolute inset-0'}`}
      />

      {!hasLiveVideo && (
        <div className="flex flex-col items-center justify-center gap-3 p-4">
          <Avatar src={profilePicture} name={username} size={large ? 'xl' : 'lg'} />
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <VideoOff className="w-3.5 h-3.5" />
            <span>Camera off</span>
          </div>
        </div>
      )}

      {/* Top badges */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5">
          {screenSharing && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-semibold backdrop-blur">
              <MonitorUp className="w-3 h-3" />
              Presenting
            </span>
          )}
          {handRaised && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/95 text-slate-950 text-[11px] font-bold backdrop-blur animate-bounce">
              <Hand className="w-3 h-3" />
              Hand Raised
            </span>
          )}
        </div>
      </div>

      {/* Bottom name & mic bar */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 dark:bg-[#060911]/80 backdrop-blur-md border border-stone-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-medium max-w-[80%]">
          {isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
          <span className="truncate">
            {username} {isLocal ? '(You)' : ''}
          </span>
        </div>

        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center backdrop-blur-md border border-stone-200 dark:border-white/10 ${
            audioEnabled
              ? 'bg-white/90 dark:bg-[#060911]/80 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-600/95 text-white'
          }`}
          title={audioEnabled ? 'Microphone on' : 'Microphone muted'}
        >
          {audioEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
        </div>
      </div>
    </div>
  );
}

export default function VideoGrid({
  localUser,
  localStream,
  screenStream,
  audioEnabled,
  videoEnabled,
  isScreenSharing,
  handRaised,
  hostId,
  remotePeers,
  reactions,
}) {
  const remoteList = Object.values(remotePeers);
  const presentingRemote = remoteList.find((p) => p.screenSharing);
  const hasStage = isScreenSharing || Boolean(presentingRemote);

  const totalCount = 1 + remoteList.length;
  const gridColsClass =
    totalCount === 1
      ? 'grid-cols-1 max-w-4xl mx-auto'
      : totalCount === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : totalCount <= 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="relative flex-1 h-full overflow-y-auto p-3 sm:p-4">
      {/* Floating DataChannel Reactions */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed bottom-24 left-6 z-30 flex flex-col gap-2">
          {reactions.map((r) => (
            <div
              key={r.id}
              className="animate-slide-up inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 dark:bg-[#0D1424]/95 border border-emerald-500/35 text-slate-900 dark:text-white text-sm shadow-xl"
            >
              <span className="text-lg">{r.emoji}</span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{r.username}</span>
            </div>
          ))}
        </div>
      )}

      {hasStage ? (
        <div className="h-full flex flex-col lg:flex-row gap-3">
          {/* Main Screen Share Stage */}
          <div className="flex-1 min-h-0">
            {isScreenSharing ? (
              <VideoTile
                stream={screenStream}
                username={`${localUser?.username} (Your Screen)`}
                profilePicture={localUser?.profilePicture}
                audioEnabled={audioEnabled}
                videoEnabled={true}
                screenSharing={true}
                handRaised={handRaised}
                isHost={hostId === localUser?.id}
                isLocal={true}
                muted={true}
                large={true}
              />
            ) : (
              <VideoTile
                stream={presentingRemote.stream}
                username={`${presentingRemote.username} (Screen)`}
                profilePicture={presentingRemote.profilePicture}
                audioEnabled={presentingRemote.audioEnabled}
                videoEnabled={true}
                screenSharing={true}
                handRaised={presentingRemote.handRaised}
                isHost={hostId === presentingRemote.userId}
                isLocal={false}
                muted={false}
                large={true}
              />
            )}
          </div>

          {/* Participant Strip */}
          <div className="lg:w-64 xl:w-72 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto shrink-0">
            <div className="w-52 lg:w-full shrink-0">
              <VideoTile
                stream={localStream}
                username={localUser?.username}
                profilePicture={localUser?.profilePicture}
                audioEnabled={audioEnabled}
                videoEnabled={videoEnabled}
                screenSharing={false}
                handRaised={handRaised}
                isHost={hostId === localUser?.id}
                isLocal={true}
                muted={true}
              />
            </div>

            {remoteList
              .filter((p) => p.socketId !== presentingRemote?.socketId)
              .map((peer) => (
                <div key={peer.socketId} className="w-52 lg:w-full shrink-0">
                  <VideoTile
                    stream={peer.stream}
                    username={peer.username || 'Participant'}
                    profilePicture={peer.profilePicture}
                    audioEnabled={peer.audioEnabled}
                    videoEnabled={peer.videoEnabled}
                    screenSharing={false}
                    handRaised={peer.handRaised}
                    isHost={hostId === peer.userId}
                    isLocal={false}
                    muted={false}
                  />
                </div>
              ))}
          </div>
        </div>
      ) : (
        <div className={`grid ${gridColsClass} gap-3 sm:gap-4 h-full auto-rows-fr items-center`}>
          <VideoTile
            stream={localStream}
            username={localUser?.username}
            profilePicture={localUser?.profilePicture}
            audioEnabled={audioEnabled}
            videoEnabled={videoEnabled}
            screenSharing={false}
            handRaised={handRaised}
            isHost={hostId === localUser?.id}
            isLocal={true}
            muted={true}
          />

          {remoteList.map((peer) => (
            <VideoTile
              key={peer.socketId}
              stream={peer.stream}
              username={peer.username || 'Participant'}
              profilePicture={peer.profilePicture}
              audioEnabled={peer.audioEnabled}
              videoEnabled={peer.videoEnabled}
              screenSharing={peer.screenSharing}
              handRaised={peer.handRaised}
              isHost={hostId === peer.userId}
              isLocal={false}
              muted={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}
