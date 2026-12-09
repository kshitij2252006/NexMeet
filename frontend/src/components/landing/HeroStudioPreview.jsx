import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Video,
  Mic,
  MicOff,
  VideoOff,
  PenTool,
  Hand,
  RotateCcw,
  MonitorUp,
  Sparkles,
  Film,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const TABS = [
  { id: 'reel', label: 'Studio Film', icon: Film },
  { id: 'stage', label: 'Live Stage', icon: Video },
  { id: 'board', label: 'Whiteboard', icon: PenTool },
];

const SWATCHES_LIGHT = ['#0f172a', '#059669', '#0284c7', '#d97706', '#e11d48'];
const SWATCHES_DARK = ['#f8fafc', '#34d399', '#38bdf8', '#fbbf24', '#fb7185'];

const PARTICIPANTS = [
  {
    name: 'Elena Vance',
    role: 'Host • Sharing Screen',
    initials: 'EV',
    bg: 'bg-emerald-50 border-emerald-200/80 dark:bg-emerald-500/10 dark:border-emerald-500/25',
    badge: 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950',
    active: true,
  },
  {
    name: 'Marcus Chen',
    role: 'Audio Active',
    initials: 'MC',
    bg: 'bg-sky-50 border-sky-200/80 dark:bg-sky-500/10 dark:border-sky-500/25',
    badge: 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950',
    active: false,
  },
  {
    name: 'Priya Nair',
    role: 'Sketching on Canvas',
    initials: 'PN',
    bg: 'bg-stone-100 border-stone-200 dark:bg-white/[0.04] dark:border-white/10',
    badge: 'bg-slate-800 text-white dark:bg-white/15 dark:text-slate-200',
    active: false,
  },
];

export default function HeroStudioPreview() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const swatches = isDark ? SWATCHES_DARK : SWATCHES_LIGHT;

  const [activeTab, setActiveTab] = useState('reel');
  const [playing, setPlaying] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [floatingReaction, setFloatingReaction] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [brushColor, setBrushColor] = useState('#059669');

  const toggleVideoPlayback = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play();
      setPlaying(true);
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'board') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!canvas.dataset.seeded) {
      canvas.dataset.seeded = '1';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.strokeRect(52, 44, 155, 74);

      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(207, 81);
      ctx.lineTo(290, 81);
      ctx.stroke();

      ctx.strokeStyle = isDark ? '#e2e8f0' : '#0f172a';
      ctx.strokeRect(290, 44, 165, 74);

      ctx.fillStyle = isDark ? '#e2e8f0' : '#1e293b';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('WebRTC Peer', 90, 85);
      ctx.fillText('Socket.IO Room', 324, 85);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(100, 160);
      ctx.quadraticCurveTo(225, 128, 368, 165);
      ctx.stroke();
    }
  }, [activeTab, isDark]);

  const getPointerPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearMiniBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  };

  const triggerReaction = (emoji) => {
    setFloatingReaction({ emoji, id: Date.now() });
    setTimeout(() => setFloatingReaction(null), 1300);
  };

  return (
    <div className="hero-stage relative mt-14 lg:mt-16 max-w-6xl mx-auto">
      <div className="rounded-[2rem] p-2 sm:p-3 bg-white/85 dark:bg-[#0B111E]/90 backdrop-blur-xl border border-stone-200/90 dark:border-emerald-500/20 shadow-[0_32px_90px_-28px_rgba(15,23,42,0.18)] dark:shadow-[0_32px_90px_-28px_rgba(16,185,129,0.22)]">
        <div className="rounded-[1.5rem] bg-[#FAF9F6] dark:bg-[#070B13] text-slate-900 dark:text-slate-100 border border-stone-200/80 dark:border-white/10 overflow-hidden">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-stone-200/80 dark:border-white/10 bg-white dark:bg-[#0B111E]">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              </div>
              <div className="h-4 w-px bg-stone-200 dark:bg-white/10 hidden sm:block" />
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tracking-wide">
                  room /{' '}
                  <span className="text-slate-900 dark:text-white font-semibold">
                    nex-8421-k9p
                  </span>
                </span>
              </div>
              <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30">
                DTLS / SRTP
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-stone-100 dark:bg-white/[0.06] border border-stone-200/80 dark:border-white/10">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage Body */}
          <div className="p-3 sm:p-5">
            {activeTab === 'reel' && (
              <div className="relative rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 bg-stone-100 dark:bg-slate-950 aspect-[16/9] max-h-[520px] w-full">
                <video
                  ref={videoRef}
                  src="/videos/studio-reel.mp4"
                  poster="/images/hero-studio.jpg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover block"
                />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-[#0B111E]/90 backdrop-blur-md border border-stone-200/80 dark:border-emerald-400/30 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      NexMeet Studio Walkthrough
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleVideoPlayback}
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-[#0B111E]/90 backdrop-blur-md border border-stone-200/80 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white hover:bg-white dark:hover:bg-[#111A2E] shadow-sm transition-all"
                  >
                    {playing ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Pause Reel
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Play Reel
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'stage' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 relative rounded-2xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 p-5 flex flex-col justify-between min-h-[280px]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/25">
                      <MonitorUp className="w-3.5 h-3.5" />
                      Spotlight Screen Share
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">60 FPS • P2P</span>
                  </div>

                  <div className="my-5 rounded-xl bg-[#FAF9F6] dark:bg-[#070B13] border border-stone-200 dark:border-white/10 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        System Architecture — Design Review
                      </span>
                      <span className="text-[11px] font-mono text-sky-700 dark:text-cyan-400">
                        Live Sync
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="h-14 rounded-lg bg-white dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 p-2 flex flex-col justify-between">
                        <span className="w-4 h-1 rounded-full bg-sky-500 dark:bg-cyan-400" />
                        <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          WebRTC Mesh
                        </span>
                      </div>
                      <div className="h-14 rounded-lg bg-white dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 p-2 flex flex-col justify-between">
                        <span className="w-4 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          STUN / TURN
                        </span>
                      </div>
                      <div className="h-14 rounded-lg bg-white dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 p-2 flex flex-col justify-between">
                        <span className="w-4 h-1 rounded-full bg-amber-500 dark:bg-amber-400" />
                        <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          DataChannel
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950 flex items-center justify-center text-[10px] font-bold">
                        YOU
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          Local Preview {handRaised ? '• Hand Raised ✋' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {micOn ? 'Mic active' : 'Mic muted'} •{' '}
                          {camOn ? 'HD Camera on' : 'Audio-only'}
                        </p>
                      </div>
                    </div>

                    {floatingReaction && (
                      <div
                        key={floatingReaction.id}
                        className="px-3 py-1 rounded-full bg-stone-100 dark:bg-white/10 border border-stone-200 dark:border-white/15 text-lg animate-slide-up"
                      >
                        {floatingReaction.emoji}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                  {PARTICIPANTS.map((person) => (
                    <div
                      key={person.name}
                      className={`rounded-2xl border p-3.5 flex items-center justify-between ${person.bg}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/15 flex items-center justify-center text-xs font-bold text-slate-800 dark:text-white shrink-0">
                          {person.initials}
                        </div>
                        <div className="min-w-0 text-left">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {person.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {person.role}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono shrink-0 ${person.badge}`}
                      >
                        {person.active ? 'LIVE' : 'SYNC'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'board' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-9 relative rounded-2xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-stone-200 dark:border-white/10 text-xs">
                    <span className="font-mono text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Draw directly on this live canvas preview
                    </span>
                    <button
                      type="button"
                      onClick={clearMiniBoard}
                      className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={240}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    className="w-full h-56 sm:h-64 cursor-crosshair touch-none block bg-[#FAF9F6] dark:bg-[#070B13]"
                  />
                </div>

                <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 p-4 flex flex-col justify-between text-left">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-3">
                      Ink Color
                    </p>
                    <div className="flex flex-wrap gap-2.5 mb-5">
                      {swatches.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setBrushColor(swatch)}
                          aria-label={`Select color ${swatch}`}
                          className={`w-7 h-7 rounded-full transition-transform border border-stone-200 dark:border-white/20 ${
                            brushColor === swatch
                              ? 'ring-2 ring-slate-900 dark:ring-emerald-400 scale-110'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every stroke normalizes across screen dimensions over Socket.IO and exports to PNG.
                    </p>
                  </div>
                  <div className="pt-3 mt-4 border-t border-stone-200 dark:border-white/10 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                    ● Undo / Redo + PNG Export
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Interactive Dock */}
            <div className="mt-4 pt-3.5 border-t border-stone-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('stage');
                    setMicOn((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    micOn
                      ? 'bg-white dark:bg-white/[0.05] border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10'
                      : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  {micOn ? 'Mic Active' : 'Muted'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('stage');
                    setCamOn((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    camOn
                      ? 'bg-white dark:bg-white/[0.05] border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10'
                      : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                  {camOn ? 'Camera' : 'Cam Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('stage');
                    setHandRaised((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    handRaised
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/40 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-white/[0.05] border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  {handRaised ? 'Lower Hand' : 'Raise Hand'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-slate-400 mr-1 hidden sm:inline">
                  DataChannel:
                </span>
                {['👏', '🔥', '✅'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setActiveTab('stage');
                      triggerReaction(emoji);
                    }}
                    className="w-8 h-8 rounded-full bg-white dark:bg-white/[0.05] hover:bg-stone-100 dark:hover:bg-white/10 border border-stone-200 dark:border-white/10 flex items-center justify-center text-sm transition-transform active:scale-90"
                    title={`Send ${emoji} reaction`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
