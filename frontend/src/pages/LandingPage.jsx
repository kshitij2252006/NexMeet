import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Video,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Cpu,
  Database,
  Lock,
  Radio,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import HeroStudioPreview from '../components/landing/HeroStudioPreview';
import StorytellingChapters from '../components/landing/StorytellingChapters';
import BentoShowcaseSection from '../components/landing/BentoShowcaseSection';
import WorkflowSection from '../components/landing/WorkflowSection';
import { useAuth } from '../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const MARQUEE_ITEMS = [
  'PEER-TO-PEER WEBRTC',
  'SOCKET.IO SIGNALING',
  'SHARED HTML5 CANVAS',
  '25 MB ENCRYPTED VAULT',
  'DTLS / SRTP MEDIA',
  'STUN & TURN READY',
  'JWT + BCRYPT SECURITY',
  'SCREEN SPOTLIGHT',
];

const SPEC_STATS = [
  { value: 'P2P', label: 'Direct WebRTC Audio & Video' },
  { value: '25 MB', label: 'Verified Room File Vault' },
  { value: '12-Round', label: 'Bcrypt + Stateless JWT Auth' },
  { value: '0', label: 'Browser Extensions Required' },
];

const ARCHITECTURE_PILLARS = [
  {
    icon: Radio,
    code: 'LAYER 01',
    title: 'WebRTC + ICE Stack',
    description:
      'Peer-to-peer media over RTCPeerConnection, DataChannel emoji reactions, and STUN/TURN config served via /api/meetings/ice-config.',
    accent:
      'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/15 dark:border-emerald-400/25',
  },
  {
    icon: Cpu,
    code: 'LAYER 02',
    title: 'Socket.IO Signaling',
    description:
      'Authenticated room events orchestrate offers, answers, ICE candidates, persistent chat messages, and normalized whiteboard strokes.',
    accent:
      'text-sky-700 bg-sky-50 border-sky-200 dark:text-cyan-400 dark:bg-cyan-500/15 dark:border-cyan-400/25',
  },
  {
    icon: Lock,
    code: 'LAYER 03',
    title: 'Hardened API Guards',
    description:
      'Helmet headers, rate limiters, NoSQL operator sanitization, Multer MIME checks, and participant-only file download authorization.',
    accent:
      'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/15 dark:border-amber-400/25',
  },
  {
    icon: Database,
    code: 'LAYER 04',
    title: 'MongoDB + Object Storage',
    description:
      'Mongoose schemas persist users, meetings, and room messages, paired with local disk in dev and S3-compatible storage in production.',
    accent:
      'text-slate-800 bg-stone-100 border-stone-300 dark:text-slate-200 dark:bg-white/10 dark:border-white/15',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [roomInput, setRoomInput] = useState('');
  const pageRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 20,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
      });

      gsap.utils.toArray('.arch-card').forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 22, scale: 0.985 },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            delay: i * 0.07,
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
    }, pageRef);

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);
    return () => {
      window.removeEventListener('load', onLoad);
      ctx.revert();
    };
  }, []);

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const cleaned = roomInput.trim().split('/').filter(Boolean).pop();
    if (!cleaned) {
      navigate(isAuthenticated ? '/dashboard' : '/register');
      return;
    }
    navigate(isAuthenticated ? `/meeting/${cleaned}` : '/login');
  };

  return (
    <div
      ref={pageRef}
      className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#060911] text-slate-900 dark:text-slate-100 overflow-x-clip transition-colors"
    >
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 studio-grid-bg overflow-hidden">
          {/* Warm sunlight in light mode / Neon emerald & cyan glow in dark mode */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[880px] h-[420px] rounded-full bg-emerald-200/35 dark:bg-emerald-500/15 blur-[130px]" />
            <div className="absolute top-36 -right-24 w-[420px] h-[420px] rounded-full bg-sky-200/35 dark:bg-cyan-500/12 blur-[120px]" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="hero-reveal inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 dark:bg-white/[0.06] backdrop-blur-md border border-stone-200/90 dark:border-emerald-400/25 text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-emerald-300 mb-7 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              <span>NexMeet Studio • Real-Time Collaboration</span>
            </div>

            <h1 className="hero-reveal font-display text-4xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-[-0.035em] text-slate-900 dark:text-white max-w-5xl mx-auto leading-[1.03]">
              Meetings that feel like being in{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-400 bg-clip-text text-transparent">
                the same sunlit room.
              </span>
            </h1>

            <p className="hero-reveal mt-6 text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Connect face-to-face over WebRTC, present your screen, sketch together on a shared canvas, and exchange verified files—without switching tabs.
            </p>

            {/* Primary CTA + Quick Room Code Join */}
            <div className="hero-reveal mt-10 flex flex-col md:flex-row items-center justify-center gap-3.5 max-w-2xl mx-auto">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full font-semibold text-sm sm:text-base text-white dark:text-slate-950 bg-slate-900 dark:bg-emerald-400 hover:bg-slate-800 dark:hover:bg-emerald-300 shadow-lg shadow-slate-900/15 dark:shadow-emerald-500/20 transition-all active:scale-[0.98] w-full md:w-auto shrink-0"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Start Free Workspace'}
                <ArrowRight className="w-4 h-4" />
              </Link>

              <form
                onSubmit={handleQuickJoin}
                className="flex items-center w-full md:w-auto flex-1 max-w-sm rounded-full p-1.5 bg-white dark:bg-white/[0.05] border border-stone-200 dark:border-white/15 shadow-sm focus-within:border-emerald-500/70 transition-colors"
              >
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  placeholder="Enter room code (xxx-xxxx-xxx)"
                  aria-label="Enter room code"
                  className="flex-1 bg-transparent px-4 py-1.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none min-w-0 font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-emerald-600 dark:bg-cyan-400 text-white dark:text-slate-950 hover:bg-emerald-700 dark:hover:bg-cyan-300 transition-colors shrink-0"
                >
                  Join Room
                </button>
              </form>
            </div>

            {/* Interactive Video & Canvas Preview */}
            <HeroStudioPreview />
          </div>
        </section>

        {/* MARQUEE + SPEC METRICS */}
        <section className="border-y border-stone-200/80 dark:border-white/10 bg-white dark:bg-[#080D18] overflow-hidden transition-colors">
          <div className="py-4 border-b border-stone-200/70 dark:border-white/10 flex overflow-hidden select-none">
            <div className="flex shrink-0 items-center gap-10 animate-marquee whitespace-nowrap">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="inline-flex items-center gap-4 font-mono text-xs tracking-[0.2em] text-slate-500 dark:text-slate-400"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {SPEC_STATS.map((stat) => (
              <div key={stat.label} className="text-left">
                <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* GSAP SCROLLTRIGGER STORYTELLING CHAPTERS */}
        <StorytellingChapters />

        {/* BENTO CAPABILITIES SHOWCASE */}
        <BentoShowcaseSection />

        {/* INTERACTIVE WORKFLOW SECTION */}
        <WorkflowSection />

        {/* ENGINEERING & SECURITY ARCHITECTURE */}
        <section
          id="architecture"
          className="py-20 sm:py-24 bg-[#F3F1EB] dark:bg-[#080D18] relative overflow-hidden transition-colors"
        >
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div>
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400 mb-4">
                  <ShieldCheck className="w-4 h-4" />
                  04 / Engineering Core
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.06]">
                  Built on production-grade primitives.
                </h2>
              </div>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-md">
                Transparent full-stack architecture with WebRTC media encryption, rate-limited endpoints, and clean modular React components.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {ARCHITECTURE_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="arch-card rounded-3xl p-6 bg-white dark:bg-[#0D1424] border border-stone-200/90 dark:border-white/10 hover:border-emerald-500/40 dark:hover:border-emerald-400/40 hover:shadow-lg transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="font-mono text-[11px] text-slate-400">{pillar.code}</span>
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center ${pillar.accent}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CLOSING CTA BAND */}
        <section className="py-20 sm:py-28 relative overflow-hidden bg-white dark:bg-[#060911] border-t border-stone-200/80 dark:border-white/10 transition-colors">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
            <span className="inline-block font-mono text-xs uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400 mb-5">
              Ready When You Are
            </span>
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold tracking-[-0.035em] text-slate-900 dark:text-white leading-[1.05]">
              Bring video, canvas, and files into one calm studio.
            </h2>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
              Create your account in seconds, spin up a room code, and invite your team directly in the browser.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full font-semibold text-base text-white dark:text-slate-950 bg-slate-900 dark:bg-emerald-400 hover:bg-slate-800 dark:hover:bg-emerald-300 shadow-lg shadow-slate-900/15 dark:shadow-emerald-500/20 transition-all w-full sm:w-auto"
              >
                {isAuthenticated ? 'Go to Your Dashboard' : 'Create Free Account'}
                <ArrowRight className="w-5 h-5" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center px-8 py-4 rounded-full font-semibold text-base border border-stone-300 dark:border-white/15 text-slate-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-white/10 transition-all w-full sm:w-auto"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ARCHITECTURAL FOOTER */}
      <footer className="border-t border-stone-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#060911] pt-14 pb-8 overflow-hidden transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-stone-200 dark:border-white/10">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-sky-600 flex items-center justify-center shadow-md shadow-emerald-600/20">
                  <Video className="w-5 h-5 text-white" />
                </div>
                <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  NexMeet
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                Full-stack real-time video conferencing, collaborative whiteboarding, and encrypted team file sharing.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400 mb-3">
                Explore
              </p>
              <a
                href="#story"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Scroll Story
              </a>
              <a
                href="#reel"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Crafted Surfaces
              </a>
              <a
                href="#workflow"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Workflow
              </a>
              <a
                href="#architecture"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Architecture
              </a>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400 mb-3">
                Workspace
              </p>
              <Link
                to="/register"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Create Account
              </Link>
              <Link
                to="/login"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Sign In
              </Link>
              <Link
                to="/dashboard"
                className="block text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                Meeting Dashboard
              </Link>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <p>React 18 • Vite • Tailwind CSS • Express • Socket.IO • MongoDB • WebRTC</p>
            <p className="font-mono">NEXMEET COLLABORATION PLATFORM</p>
          </div>

          <div
            aria-hidden="true"
            className="mt-8 select-none text-center font-display font-extrabold tracking-[-0.05em] text-[17vw] sm:text-[13vw] leading-[0.82] text-slate-900/[0.04] dark:text-white/[0.04]"
          >
            NEXMEET
          </div>
        </div>
      </footer>
    </div>
  );
}
