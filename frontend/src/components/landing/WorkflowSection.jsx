import { useState } from 'react';
import { Link2, Radio, PenTool, FolderCheck, ArrowRight } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Generate an Instant Room',
    subtitle: 'Create a unique xxx-xxxx-xxx meeting code or paste an invite URL.',
    detail:
      'Spin up a dedicated room directly from your dashboard in one click. Invalid or ended rooms are validated before anyone joins.',
    icon: Link2,
    tag: 'DASHBOARD LIFECYCLE',
    previewTitle: 'Room Provisioned',
    previewCode: 'nex-4920-x8m',
    metrics: ['Host End-Meeting Control', 'Recent History Log', 'One-Click Invite Copy'],
  },
  {
    num: '02',
    title: 'Connect Over Peer-to-Peer WebRTC',
    subtitle: 'Authenticated Socket.IO signaling negotiates direct media streams.',
    detail:
      'JWT-verified sockets exchange offers, answers, and ICE candidates using STUN/TURN servers served securely from /api/meetings/ice-config.',
    icon: Radio,
    tag: 'SIGNALING & MEDIA',
    previewTitle: 'ICE Negotiation Complete',
    previewCode: 'DTLS / SRTP Active',
    metrics: ['Adaptive Participant Grid', 'Camera / Mic Controls', 'Screen Spotlight Stage'],
  },
  {
    num: '03',
    title: 'Co-Create on the Live Canvas',
    subtitle: 'Sketch diagrams and user flows simultaneously in real time.',
    detail:
      'Throttled point batches normalize coordinates across laptops and tablets, complete with pen, eraser, custom swatches, undo/redo, and PNG export.',
    icon: PenTool,
    tag: 'COLLABORATIVE BOARD',
    previewTitle: 'Canvas Synchronized',
    previewCode: 'Normalized X/Y Strokes',
    metrics: ['Stroke-Based Undo / Redo', 'Custom Color Picker', 'Instant PNG Snapshot'],
  },
  {
    num: '04',
    title: 'Exchange Chat & Vault Files',
    subtitle: 'Keep context persistent inside the room—not scattered across apps.',
    detail:
      'Messages persist in MongoDB while uploaded documents are authorized strictly for room participants via local disk or S3-compatible storage.',
    icon: FolderCheck,
    tag: 'PERSISTENT CONTEXT',
    previewTitle: 'Artifacts Secured',
    previewCode: 'Participant-Only Access',
    metrics: ['25 MB Upload Ceiling', 'MIME + Extension Guard', 'Live Upload Progress'],
  },
];

export default function WorkflowSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = STEPS[activeIndex];
  const ActiveIcon = current.icon;

  return (
    <section
      id="workflow"
      className="py-18 sm:py-24 bg-[#FAF9F6] dark:bg-[#060911] border-y border-stone-200/80 dark:border-white/10 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400 mb-4">
            <span className="w-6 h-px bg-emerald-600 dark:bg-emerald-400" />
            03 / Studio Workflow
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.06]">
            From invite link to live collaboration in seconds.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Numbered Steps */}
          <div className="lg:col-span-7 divide-y divide-stone-200 dark:divide-white/10 border-y border-stone-200 dark:border-white/10">
            {STEPS.map((step, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left py-6 px-4 sm:px-5 transition-all flex items-start justify-between gap-4 rounded-xl ${
                    active
                      ? 'bg-white dark:bg-white/[0.05] shadow-sm'
                      : 'hover:bg-white/60 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start gap-4 sm:gap-6">
                    <span
                      className={`font-mono text-sm font-bold pt-1 transition-colors ${
                        active
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {step.num}
                    </span>
                    <div>
                      <h3
                        className={`font-display text-xl sm:text-2xl font-bold tracking-tight transition-colors ${
                          active
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm sm:text-base text-slate-500 dark:text-slate-400">
                        {step.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-5 h-5 shrink-0 mt-1.5 transition-all ${
                      active
                        ? 'text-emerald-600 dark:text-emerald-400 translate-x-0 opacity-100'
                        : 'text-slate-400 -translate-x-2 opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Crisp Schematic Preview Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-[2rem] p-7 sm:p-8 bg-white dark:bg-[#0D1424] text-slate-900 dark:text-white border border-stone-200 dark:border-white/10 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono text-[11px] tracking-widest uppercase text-emerald-700 dark:text-emerald-400">
                {current.tag}
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-stone-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-stone-200 dark:border-white/10">
                Step {current.num} / 04
              </span>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-sky-600 flex items-center justify-center mb-5 shadow-md shadow-emerald-600/20">
              <ActiveIcon className="w-6 h-6 text-white" />
            </div>

            <h4 className="font-display text-2xl font-bold tracking-tight">
              {current.previewTitle}
            </h4>
            <p className="mt-2 font-mono text-xs text-sky-700 dark:text-cyan-300 bg-sky-50 dark:bg-cyan-500/15 border border-sky-200 dark:border-cyan-400/25 inline-block px-3 py-1 rounded-full">
              {current.previewCode}
            </p>

            <p className="mt-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {current.detail}
            </p>

            <div className="mt-7 pt-6 border-t border-stone-200 dark:border-white/10 space-y-2.5">
              {current.metrics.map((metric) => (
                <div
                  key={metric}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  <span>{metric}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
