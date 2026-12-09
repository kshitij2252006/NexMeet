import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Video, PenTool, FolderUp, Link2 } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  {
    num: '01',
    tag: 'Chapter 01 • Instant Entry',
    title: 'Walk straight into the room, not a maze of downloads.',
    body: 'Generate an instant xxx-xxxx-xxx room code or paste an invitation URL from your dashboard. Every session starts right in the browser with JWT room verification.',
    image: '/images/remote-sync.jpg',
    imageAlt: 'Engineer smiling on a live laptop video call in a sunlit studio',
    icon: Link2,
    accent:
      'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/25',
    captionTitle: 'Room Ready in 1 Click',
    captionMeta: 'nex-4920-x8m • Zero Browser Plugins',
  },
  {
    num: '02',
    tag: 'Chapter 02 • Real-Time Media',
    title: 'Face-to-face clarity powered by peer-to-peer WebRTC.',
    body: 'Direct RTCPeerConnection audio and video streams negotiated over Socket.IO with STUN/TURN fallback, screen spotlighting, and instant DataChannel reactions.',
    video: '/videos/studio-reel.mp4',
    poster: '/images/hero-studio.jpg',
    icon: Video,
    accent:
      'text-sky-700 bg-sky-50 border-sky-200 dark:text-cyan-300 dark:bg-cyan-500/15 dark:border-cyan-400/25',
    captionTitle: 'DTLS / SRTP Encrypted Streams',
    captionMeta: 'Adaptive Grid + Screen Spotlight',
  },
  {
    num: '03',
    tag: 'Chapter 03 • Visual Thinking',
    title: 'Sketch system flows together before ideas go stale.',
    body: 'Open the collaborative HTML5 whiteboard anytime during a call. Normalized coordinates align strokes across laptops and tablets, complete with undo/redo and PNG export.',
    image: '/images/whiteboard-craft.jpg',
    imageAlt: 'Tablet and stylus showing an architectural diagram on a light whiteboard',
    icon: PenTool,
    accent:
      'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-400/25',
    captionTitle: 'Multiplayer Canvas Sync',
    captionMeta: 'Pen • Eraser • Swatches • PNG Export',
  },
  {
    num: '04',
    tag: 'Chapter 04 • Persistent Context',
    title: 'Keep every decision, message, and file in one vault.',
    body: 'Room chat persists in MongoDB while uploaded PDFs, decks, and images up to 25 MB are protected with Multer MIME checks and participant-only download guards.',
    image: '/images/hero-studio.jpg',
    imageAlt: 'Sunlit minimalist workspace monitor displaying collaborative whiteboard and video grid',
    icon: FolderUp,
    accent:
      'text-slate-800 bg-stone-100 border-stone-300 dark:text-slate-200 dark:bg-white/10 dark:border-white/15',
    captionTitle: 'Participant-Only Vault',
    captionMeta: 'Up to 25 MB • Local or S3 Storage',
  },
];

export default function StorytellingChapters() {
  const containerRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.story-card');

      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          { y: 32, scale: 0.98 },
          {
            y: 0,
            scale: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 80%',
              end: 'bottom 35%',
              onEnter: () => setActiveChapter(index),
              onEnterBack: () => setActiveChapter(index),
            },
          }
        );

        const media = card.querySelector('.story-media');
        if (media) {
          gsap.fromTo(
            media,
            { scale: 1.07 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }
      });

      ScrollTrigger.refresh();
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const current = CHAPTERS[activeChapter];
  const CurrentIcon = current.icon;

  return (
    <section
      id="story"
      ref={containerRef}
      className="py-20 sm:py-28 bg-[#FAF9F6] dark:bg-[#060911] border-t border-stone-200/80 dark:border-white/10 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Storytelling Narrative */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400 mb-5">
              <span className="w-6 h-px bg-emerald-600 dark:bg-emerald-400" />
              Scroll Storytelling
            </span>

            {/* Chapter Progress Pills */}
            <div className="flex items-center gap-2 mb-7">
              {CHAPTERS.map((chap, idx) => (
                <div
                  key={chap.num}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeChapter
                      ? 'w-10 bg-slate-900 dark:bg-emerald-400'
                      : idx < activeChapter
                        ? 'w-5 bg-emerald-600 dark:bg-cyan-400'
                        : 'w-5 bg-stone-300 dark:bg-white/15'
                  }`}
                />
              ))}
              <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                {current.num} / 04
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono border mb-4 bg-white dark:bg-white/[0.05] border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200">
              <CurrentIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {current.tag}
            </div>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.08]">
              {current.title}
            </h2>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {current.body}
            </p>

            {/* Quick Chapter List */}
            <div className="mt-9 pt-7 border-t border-stone-200 dark:border-white/10 space-y-3">
              {CHAPTERS.map((chap, idx) => {
                const active = idx === activeChapter;
                return (
                  <div
                    key={chap.num}
                    className={`flex items-center justify-between text-sm transition-colors ${
                      active
                        ? 'text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-xs">{chap.num}</span>
                      <span>{chap.captionTitle}</span>
                    </span>
                    {active && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Vertical Media Chapters */}
          <div className="lg:col-span-7 space-y-10 sm:space-y-14">
            {CHAPTERS.map((chap) => {
              const Icon = chap.icon;
              return (
                <article
                  key={chap.num}
                  className="story-card rounded-[2rem] bg-white dark:bg-[#0D1424] border border-stone-200/90 dark:border-white/10 p-3 sm:p-4 shadow-[0_20px_60px_-24px_rgba(15,23,42,0.12)]"
                >
                  <div className="relative rounded-[1.45rem] overflow-hidden bg-stone-100 dark:bg-slate-950 aspect-[16/10]">
                    {chap.video ? (
                      <video
                        src={chap.video}
                        poster={chap.poster}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="story-media w-full h-full object-cover block"
                      />
                    ) : (
                      <img
                        src={chap.image}
                        alt={chap.imageAlt}
                        className="story-media w-full h-full object-cover block"
                      />
                    )}
                  </div>

                  <div className="px-3 sm:px-4 pt-5 pb-3 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        {chap.tag}
                      </p>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1">
                        {chap.captionTitle}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${chap.accent}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {chap.captionMeta}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
