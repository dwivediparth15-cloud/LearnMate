import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  Mic,
  Search,
  Send,
  Sparkles,
  Target,
} from 'lucide-react';
import type { ProblemId, RunState } from '../types';

interface LearningOSPageProps {
  runState: RunState | null;
  activeProblemId: ProblemId;
  draft: string;
  onDraftChange: (val: string) => void;
  onSubmitMessage: (text: string) => void;
  onStartNewRun: () => void;
  onShowSolution: () => void;
  onSelectProblemAndOpenCoach: (problemId: ProblemId) => void;
  onGoToHub: () => void;
  onGoToTools: () => void;
  onGoToCoach: () => void;
  timerRunning: boolean;
  focusSeconds: number;
  onToggleTimer: () => void;
  isSubmitting: boolean;
  isBusy: boolean;
}

type OsFilter = 'all' | 'logic' | 'visual' | 'focus';

interface OsCard {
  id: string;
  category: Exclude<OsFilter, 'all'>;
  title: string;
  brief: string;
  subtitle: string;
  tone: 'pink' | 'orange';
  problemId?: ProblemId;
}

const OS_CARDS: OsCard[] = [
  {
    id: 'universal-math',
    category: 'logic',
    title: 'Universal Math',
    brief: 'Brief 001',
    subtitle: 'Solve Algebra, Calculus, Geometry & Word Problems via hints.',
    tone: 'pink',
    problemId: 'custom_math',
  },
  {
    id: 'universal-coding',
    category: 'logic',
    title: 'Universal Coding',
    brief: 'Brief 002',
    subtitle: 'Solve DSA, Algorithms, Debugging & SQL via progressive hints.',
    tone: 'orange',
    problemId: 'custom_coding',
  },
  {
    id: 'focus-sprint',
    category: 'focus',
    title: 'Focus Mode',
    brief: 'Brief 003',
    subtitle: 'Run a distraction-free 15-min problem-solving block.',
    tone: 'pink',
  },
  {
    id: 'trace-odyssey',
    category: 'visual',
    title: 'Trace Odyssey',
    brief: 'Brief 004',
    subtitle: 'Master low, high, and mid bounds for Target 31.',
    tone: 'orange',
    problemId: 'target_31',
  },
  {
    id: 'absent-stop',
    category: 'logic',
    title: 'Exit Condition',
    brief: 'Brief 005',
    subtitle: 'Verify low > high termination on Absent Target 25.',
    tone: 'pink',
    problemId: 'target_25',
  },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getProblemBadge(problemId: ProblemId): string {
  if (problemId === 'custom_coding') return 'Any Coding Question';
  if (problemId === 'custom_math') return 'Any Math Problem';
  if (problemId === 'target_8') return 'Target 8';
  if (problemId === 'target_25') return 'Target 25';
  return 'Target 31';
}

export function LearningOSPage({
  runState,
  activeProblemId,
  draft,
  onDraftChange,
  onSubmitMessage,
  onStartNewRun,
  onShowSolution,
  onSelectProblemAndOpenCoach,
  onGoToHub,
  onGoToTools,
  onGoToCoach,
  timerRunning,
  focusSeconds,
  onToggleTimer,
  isSubmitting,
  isBusy,
}: LearningOSPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<OsFilter>('all');

  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const solutionUnlocked = hintCount >= maxHints;
  const runCompleted = runState?.runCompleted ?? false;
  const badgeLabel = getProblemBadge(activeProblemId);
  const isCustomMath = activeProblemId === 'custom_math';
  const isCustomCoding = activeProblemId === 'custom_coding';
  const remainingTurns = Math.max(0, maxTurns - turnCount);

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return OS_CARDS.filter((c) => {
      if (activeFilter !== 'all' && c.category !== activeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.brief.toLowerCase().includes(q)
      );
    });
  }, [activeFilter, searchTerm]);

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isBusy || runCompleted) return;
    onSubmitMessage(draft);
    onGoToCoach();
  };

  // Real progress ratio for circular ring
  const ringRatio = runCompleted ? 1 : turnCount / maxTurns;
  const ringCirc = 2 * Math.PI * 16;
  const ringOffset = ringCirc * (1 - ringRatio);

  // Real roadmap marker position across 4 stages (12% -> 38% -> 64% -> 88%)
  const markerLeftPct = runCompleted
    ? 88
    : turnCount === 0
      ? 14
      : turnCount === 1
        ? 40
        : 66;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToHub}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page 1 · Study Hub</span>
          </button>
          <button
            type="button"
            onClick={onGoToTools}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-200 hover:bg-orange-500/30 text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Page 2 · Tools & Analytics</span>
          </button>
          <button
            type="button"
            onClick={onGoToCoach}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 hover:bg-fuchsia-500/30 text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Page 3 · Practice & Coach</span>
          </button>
        </div>

        <span className="text-xs font-medium text-indigo-200">
          Page 4 · Learning OS Path & Interactive Roadmap
        </span>
      </div>

      {/* Main Learning OS Surface */}
      <section
        aria-label="Learning OS Workspace"
        className="learning-os-surface rounded-3xl p-5 sm:p-7"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Playful Doodle Banner + Cadence + My Modules */}
          <div className="lg:col-span-4 space-y-5">
            <div className="learning-os-blue rounded-3xl p-5 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900/75">
                  Learning OS
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/60 text-[11px] font-bold text-slate-900">
                  {badgeLabel}
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-950 leading-snug">
                Guided Path &amp; Upcoming Lessons
              </h2>

              {/* Playful Line-Art Study Doodles SVG */}
              <svg
                viewBox="0 0 280 120"
                className="w-full h-28 my-2"
                aria-hidden="true"
              >
                {/* Sketchy icons & playful study path */}
                <circle cx="48" cy="44" r="18" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                <path d="M40 44 L46 50 L57 38" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />

                <rect x="115" y="24" width="44" height="44" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2" transform="rotate(-8 137 46)" />
                <text x="127" y="52" fill="#0f172a" fontSize="14" fontFamily="monospace" fontWeight="700">
                  mid
                </text>

                <polygon points="222,22 248,66 196,66" fill="#ffffff" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
                <text x="213" y="58" fill="#0f172a" fontSize="12" fontFamily="monospace" fontWeight="700">
                  L/H
                </text>

                <path
                  d="M 68 48 Q 92 78, 114 48 M 162 46 Q 182 22, 200 46"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle cx="88" cy="96" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
                <circle cx="174" cy="92" r="4" fill="#fb923c" stroke="#0f172a" strokeWidth="1.5" />
              </svg>

              {/* 5-Stage Real Progress Cap Strip */}
              <div className="mt-2 rounded-2xl bg-white p-3.5 shadow-sm">
                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[
                    { label: 'Rules', done: true },
                    { label: 'T1', done: turnCount >= 1 },
                    { label: 'T2', done: turnCount >= 2 },
                    { label: 'T3', done: turnCount >= 3 },
                    { label: 'Done', done: runCompleted },
                  ].map((step) => (
                    <div key={step.label} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-slate-500">
                        {step.label}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center ${
                          step.done
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-900 text-white/80'
                        }`}
                      >
                        <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* My Courses / Modules List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-bold text-slate-900">My Modules</h3>
                <span className="text-xs font-mono text-slate-500">
                  3 active
                </span>
              </div>

              <button
                type="button"
                onClick={onGoToCoach}
                className="w-full rounded-full bg-slate-950 text-white px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-800 transition-colors cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-bold leading-tight">Path</div>
                    <div className="text-xs text-slate-300">
                      Unlock the Array Grid
                    </div>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full border border-white/25 flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTimer}
                className="w-full rounded-full bg-white border border-slate-200 text-slate-900 px-4 py-3 flex items-center justify-between gap-3 hover:border-blue-400 transition-colors cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-bold leading-tight">Mode</div>
                    <div className="text-xs text-slate-500 font-mono">
                      Focus Sprint · {formatTimer(focusSeconds)}{' '}
                      {timerRunning ? '(Live)' : ''}
                    </div>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={onGoToTools}
                className="w-full rounded-full bg-white border border-slate-200 text-slate-900 px-4 py-3 flex items-center justify-between gap-3 hover:border-orange-400 transition-colors cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-bold leading-tight">Lab</div>
                    <div className="text-xs text-slate-500">
                      Search-Space Halving Curve
                    </div>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>

          {/* Center Column: Search + Featured Lab Card + Filter Pills + Pastel Cards */}
          <div className="lg:col-span-4 space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search modules..."
                aria-label="Search Learning OS modules"
                className="w-full rounded-full bg-white border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-sm"
              />
            </div>

            {/* Featured Periwinkle Lab Card */}
            <div className="learning-os-blue rounded-3xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>

                {/* Circular Turn Progress Ring */}
                <div className="relative w-11 h-11 flex items-center justify-center">
                  <svg viewBox="0 0 40 40" className="w-11 h-11 -rotate-90" aria-hidden="true">
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="rgba(15,23,42,0.16)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="3"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-bold font-mono text-slate-950">
                    {turnCount}/{maxTurns}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-950 leading-tight">
                  {isCustomCoding
                    ? 'Coding Lab: Open AI Solver'
                    : isCustomMath
                      ? 'Math Problem Lab: Open AI Solver'
                      : `Binary Search Lab: ${badgeLabel}`}
                </h3>
                <p className="text-xs font-medium text-slate-800 mt-1">
                  LearnMate Socratic Coach · Hints {hintCount}/{maxHints}
                </p>
              </div>

              <button
                type="button"
                onClick={onGoToCoach}
                className="px-5 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold tracking-wide transition-colors cursor-pointer"
              >
                JOIN NOW
              </button>
            </div>

            {/* Category Filter Pills (Logic / Visual / Focus) */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Learning OS Categories">
              {(
                [
                  { id: 'all', label: 'All', Icon: Sparkles },
                  { id: 'logic', label: 'Logic', Icon: Lightbulb },
                  { id: 'visual', label: 'Visual', Icon: Eye },
                  { id: 'focus', label: 'Focus', Icon: Compass },
                ] as const
              ).map((pill) => {
                const selected = activeFilter === pill.id;
                const PillIcon = pill.Icon;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveFilter(pill.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-950 border-slate-950 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <PillIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 2-Column Orchid Pink & Tangerine Orange Module Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    if (card.problemId) {
                      onSelectProblemAndOpenCoach(card.problemId);
                    } else {
                      onToggleTimer();
                    }
                  }}
                  className={`${
                    card.tone === 'pink' ? 'learning-os-pink' : 'learning-os-orange'
                  } rounded-3xl p-4 text-left flex flex-col justify-between min-h-[170px] hover:brightness-105 transition-all cursor-pointer shadow-sm`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="w-8 h-8 rounded-full bg-slate-950 text-white flex items-center justify-center">
                      {card.tone === 'pink' ? (
                        <Target className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Clock className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="px-2 py-0.5 rounded-full border border-slate-900/30 text-[10px] font-bold font-mono text-slate-950">
                      {card.problemId
                        ? `${turnCount}/${maxTurns}`
                        : timerRunning
                          ? 'LIVE'
                          : '15m'}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="text-[11px] font-semibold text-slate-900/75">
                      {card.brief}
                    </div>
                    <div className="text-base font-bold text-slate-950 leading-tight mt-0.5">
                      {card.title}
                    </div>
                    <p className="text-xs text-slate-900/85 mt-1 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: AI Assistant Halo Card + Quick Ask + Milestone Roadmap */}
          <div className="lg:col-span-4 space-y-4">
            <div className="learning-os-blue rounded-3xl p-5 flex flex-col items-center text-center space-y-4 shadow-sm">
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-bold text-slate-900">
                  AI Assistant
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/60 text-[11px] font-semibold text-slate-900">
                  {runCompleted ? 'Complete' : 'Online'}
                </span>
              </div>

              {/* Swirling Glowing Halo Ring SVG */}
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="w-full h-full" aria-hidden="true">
                  <defs>
                    <linearGradient id="haloGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                      <stop offset="50%" stopColor="#e0e7ff" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#f5d0fe" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="70"
                    cy="70"
                    r="44"
                    fill="none"
                    stroke="url(#haloGrad)"
                    strokeWidth="9"
                    opacity="0.85"
                  />
                  <ellipse
                    cx="70"
                    cy="70"
                    rx="52"
                    ry="38"
                    transform="rotate(24 70 70)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                    opacity="0.7"
                  />
                  <ellipse
                    cx="70"
                    cy="70"
                    rx="50"
                    ry="36"
                    transform="rotate(-28 70 70)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3"
                    opacity="0.55"
                  />
                </svg>
              </div>

              <div className="px-4 py-1.5 rounded-full bg-white/50 border border-white/60 text-xs font-semibold text-slate-900">
                {isCustomCoding
                  ? 'Hi! Paste any coding question for guided hints!'
                  : isCustomMath
                    ? 'Hi! Paste any math problem for guided hints!'
                    : `Hi! Ready to trace ${badgeLabel}?`}
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoToCoach}
                  title="Open 5-Step Draft"
                  aria-label="Open 5-step trace outline on Page 3"
                  className="w-10 h-10 rounded-full bg-white text-slate-900 hover:bg-slate-100 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onGoToCoach}
                  title="Open AI Coach"
                  aria-label="Open AI Coach voice and chat on Page 3"
                  className="w-12 h-12 rounded-full bg-slate-950 text-white hover:bg-slate-800 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Mic className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onGoToTools}
                  title="Inspect Range Curve"
                  aria-label="View Search-Space Curve on Page 2"
                  className="w-10 h-10 rounded-full bg-white text-slate-900 hover:bg-slate-100 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <Layers className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Quick Ask Composer + Action Pills */}
            <form
              onSubmit={handleQuickSubmit}
              className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">
                  {remainingTurns} {remainingTurns === 1 ? 'turn' : 'turns'} left
                </span>
                <span>Powered by LearnMate AI</span>
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2 focus-within:border-blue-500">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => onDraftChange(e.target.value)}
                  disabled={runCompleted || isSubmitting || isBusy}
                  placeholder={
                    isCustomCoding
                      ? 'Ask any coding question or paste code...'
                      : isCustomMath
                        ? 'Ask any math problem or submit a step...'
                        : `Ask or trace ${badgeLabel}...`
                  }
                  aria-label="Quick trace input"
                  className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={runCompleted || isSubmitting || isBusy}
                  aria-label="Submit trace to AI Coach"
                  className="w-8 h-8 rounded-full bg-slate-950 text-white hover:bg-slate-800 disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onGoToCoach}
                  className="px-3 py-1 rounded-full bg-slate-950 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Open Coach
                </button>
                <button
                  type="button"
                  onClick={onStartNewRun}
                  disabled={isBusy}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  New Run
                </button>
                {!runCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      onShowSolution();
                      onGoToCoach();
                    }}
                    disabled={isBusy || !solutionUnlocked}
                    title={
                      solutionUnlocked
                        ? 'Show full worked solution'
                        : `Use all ${maxHints} hints first (${hintCount}/${maxHints})`
                    }
                    className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {solutionUnlocked
                      ? 'Show Solution'
                      : `Locked (${hintCount}/${maxHints} hints)`}
                  </button>
                )}
              </div>
            </form>

            {/* Interactive Milestone Roadmap Timeline */}
            <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Roadmap</h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Turn {turnCount}/{maxTurns}
                </span>
              </div>

              <div className="relative pt-5 pb-1 space-y-2.5">
                {/* Vertical Timeline Marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 pointer-events-none transition-[left] duration-300"
                  style={{ left: `${markerLeftPct}%` }}
                  aria-hidden="true"
                >
                  <span className="absolute -top-1 -left-3.5 px-1.5 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-mono font-bold">
                    {runCompleted ? 'Done' : `T${Math.min(turnCount + 1, maxTurns)}`}
                  </span>
                </div>

                <div className="flex items-center">
                  <span className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-semibold shadow-sm">
                    1 · Read Algorithm Rules
                  </span>
                </div>
                <div className="flex items-center pl-8">
                  <span className="px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-semibold shadow-sm">
                    2 · Map Initial Bounds
                  </span>
                </div>
                <div className="flex items-center pl-4">
                  <span className="px-3 py-1.5 rounded-full bg-blue-300 text-slate-950 text-[11px] font-semibold shadow-sm">
                    3 · Refine with Socratic Hints
                  </span>
                </div>
                <div className="flex items-center pl-10">
                  <span className="px-3 py-1.5 rounded-full bg-indigo-200 text-slate-950 text-[11px] font-semibold shadow-sm">
                    4 · Mastery Summary
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
