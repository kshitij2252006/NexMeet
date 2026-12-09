import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Video,
  MonitorUp,
  PenTool,
  MessageSquare,
  FolderUp,
  ArrowUpRight,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export default function BentoShowcaseSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.bento-card');
      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 24, scale: 0.985 },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            delay: (i % 2) * 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 94%',
              once: true,
            },
          }
        );
      });
      ScrollTrigger.refresh();
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="reel"
      ref={sectionRef}
      className="py-18 sm:py-24 bg-white dark:bg-[#080D18] border-t border-stone-200/80 dark:border-white/10 relative transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-cyan-400 mb-4">
              <span className="w-6 h-px bg-sky-600 dark:bg-cyan-400" />
              02 / Crafted Surfaces
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.06]">
              One airy workspace.
              <br />
              <span className="text-slate-400 dark:text-slate-500">
                Four synchronized engines.
              </span>
            </h2>
          </div>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
            Built to feel calm and effortless—combining peer-to-peer media, shared canvas, room chat, and verified files without visual clutter.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 01 — Sunlit Media & Spotlight */}
          <div className="bento-card lg:col-span-7 group rounded-[2rem] p-7 sm:p-9 bg-[#FAF9F6] dark:bg-[#0D1424] border border-stone-200/90 dark:border-white/10 flex flex-col justify-between min-h-[360px] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:hover:border-emerald-400/40">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                  01 — WEBRTC MEDIA
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Peer-to-Peer Video & Screen Spotlight
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
                  Direct{' '}
                  <code className="font-mono text-slate-800 dark:text-emerald-300 bg-stone-200/70 dark:bg-white/10 px-1.5 py-0.5 rounded">
                    RTCPeerConnection
                  </code>{' '}
                  media with instant track replacement for screen sharing and graceful audio-only fallback.
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-white/10 border border-stone-200 dark:border-white/10 flex items-center justify-center shrink-0">
                <Video className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 bg-white dark:bg-slate-950 h-40 relative">
                <img
                  src="/images/hero-studio.jpg"
                  alt="NexMeet workspace monitor and laptop"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-white/95 dark:bg-[#0B111E]/90 text-slate-800 dark:text-emerald-300 border border-stone-200 dark:border-emerald-400/30 shadow-sm">
                  <MonitorUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Screen Stage Active
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 p-4 flex flex-col justify-between h-40">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-slate-400">ICE CONFIG</span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    STUN
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">+ TURN relay ready</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card 02 — Whiteboard */}
          <div className="bento-card lg:col-span-5 group rounded-[2rem] p-7 sm:p-9 bg-[#F3F1EB] dark:bg-[#0D1424] border border-stone-200/90 dark:border-white/10 flex flex-col justify-between min-h-[360px] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:hover:border-cyan-400/40">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-sky-700 dark:text-cyan-400">
                  02 — LIVE CANVAS
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Multiplayer Whiteboard
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Normalized coordinates across every screen size with stroke-based undo/redo and instant PNG export.
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-white/10 border border-stone-200 dark:border-white/10 flex items-center justify-center shrink-0">
                <PenTool className="w-5 h-5 text-sky-600 dark:text-cyan-400" />
              </div>
            </div>

            <div className="mt-8 rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 bg-white dark:bg-slate-950 h-40">
              <img
                src="/images/whiteboard-craft.jpg"
                alt="Minimalist collaborative whiteboard tablet"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
            </div>
          </div>

          {/* Card 03 — Room Chat & DataChannels */}
          <div className="bento-card lg:col-span-5 group rounded-[2rem] p-7 sm:p-9 bg-slate-900 dark:bg-gradient-to-br dark:from-[#0D1A22] dark:to-[#091218] text-white border border-slate-800 dark:border-emerald-500/25 flex flex-col justify-between min-h-[300px] transition-all duration-300 hover:-translate-y-1 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-emerald-400">
                  03 — MESSAGING & REACTIONS
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Room Chat + DataChannel Pulse
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                  Persistent Socket.IO chat stored in MongoDB paired with peer-to-peer emoji reactions and hand raises.
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5 text-emerald-400" />
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-2">
              {['Socket.IO History', 'Unread Badges', 'Raise Hand', 'DataChannel Emoji'].map(
                (tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 border border-white/15 text-slate-100"
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Card 04 — Protected File Vault */}
          <div className="bento-card lg:col-span-7 group rounded-[2rem] p-7 sm:p-9 bg-[#FAF9F6] dark:bg-[#0D1424] border border-stone-200/90 dark:border-white/10 flex flex-col justify-between min-h-[300px] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:hover:border-amber-400/40">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-amber-700 dark:text-amber-400">
                  04 — PARTICIPANT VAULT
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Verified File Sharing up to 25 MB
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                  Upload and download PDFs, documents, slides, and archives with Multer MIME validation, progress feedback, and S3-compatible production storage.
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-white/10 border border-stone-200 dark:border-white/10 flex items-center justify-center shrink-0">
                <FolderUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              {['PDF', 'DOCX', 'PPTX', 'XLSX', 'CSV', 'PNG', 'WEBP', 'ZIP'].map((ext) => (
                <span
                  key={ext}
                  className="px-3.5 py-1.5 rounded-xl font-mono text-xs font-semibold bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-stone-200 dark:border-white/10"
                >
                  .{ext}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
