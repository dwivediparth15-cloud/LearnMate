import { ArrowUpRight, Bot, Cpu, Sparkles } from 'lucide-react';
import type { ProblemId, RunState } from '../types';

interface LearningJourneyCardProps {
  runState: RunState | null;
  problemId: ProblemId;
  onAskNow: () => void;
  onViewCoach: () => void;
}

function getProblemBadge(problemId: ProblemId): string {
  if (problemId === 'custom_coding') return 'Any Coding Question';
  if (problemId === 'custom_math') return 'Any Math Problem';
  if (problemId === 'target_8') return 'Target 8';
  if (problemId === 'target_25') return 'Target 25';
  return 'Target 31';
}

export function LearningJourneyCard({
  runState,
  problemId,
  onAskNow,
  onViewCoach,
}: LearningJourneyCardProps) {
  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const runCompleted = runState?.runCompleted ?? false;
  const badgeLabel = getProblemBadge(problemId);

  const progressRatio = runCompleted
    ? 1
    : Math.min(Math.max(turnCount / maxTurns, 0), 1);

  // Semi-circle arc geometry (radius = 68, arc length = pi * 68 ~= 213.6)
  const radius = 68;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength * (1 - progressRatio);

  const statusLabel = runCompleted
    ? runState?.summary?.level ?? 'Session Complete'
    : turnCount === 0
      ? 'Ready to Trace'
      : 'In Progress';

  return (
    <section
      aria-label="Track Your Learning Journey"
      className="journey-plum-card rounded-2xl p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-pink-300">
            Learning Journey & AI Hub
          </p>
          <h2 className="text-xl font-bold text-white tracking-tight mt-0.5">
            Track Your Learning Journey
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-pink-100">
          <Sparkles className="w-3.5 h-3.5 text-pink-300" aria-hidden="true" />
          <span>{badgeLabel}</span>
        </span>
      </div>

      {/* Semi-Circular Session Gauge + 2 Real Stat Sub-Cards */}
      <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-4">
        <div className="flex flex-col items-center justify-center pt-1">
          <div className="relative w-48 h-28 flex items-end justify-center">
            <svg
              viewBox="0 0 160 92"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M 12 82 A 68 68 0 0 1 148 82"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M 12 82 A 68 68 0 0 1 148 82"
                fill="none"
                stroke="#f9a8d4"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="absolute bottom-1 text-center">
              <div className="text-[11px] font-medium text-pink-200">
                {statusLabel}
              </div>
              <div className="text-2xl font-bold text-white font-mono tabular-nums mt-0.5">
                {turnCount}/{maxTurns}{' '}
                <span className="text-sm font-normal text-pink-200/80">
                  Turns
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onViewCoach}
            className="rounded-xl bg-white/[0.06] border border-white/10 hover:border-pink-300/45 p-3.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-pink-100/80 leading-snug">
                Turns
                <br />
                Completed
              </span>
              <span className="w-7 h-7 rounded-full border border-white/20 text-pink-100 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums mt-3">
              {turnCount}/{maxTurns}
            </div>
          </button>

          <button
            type="button"
            onClick={onAskNow}
            className="rounded-xl bg-white/[0.06] border border-white/10 hover:border-pink-300/45 p-3.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-pink-100/80 leading-snug">
                Hints
                <br />
                Remaining
              </span>
              <span className="w-7 h-7 rounded-full border border-white/20 text-pink-100 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums mt-3">
              {Math.max(0, maxHints - hintCount)}/{maxHints}
            </div>
          </button>
        </div>
      </div>

      {/* Warm Amber "Ask AI Mentor" Banner */}
      <div className="mentor-amber-card rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#2B1D12]/80 border border-amber-200/30 text-amber-200 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white leading-tight">
              Ask AI Mentor
            </h3>
            <p className="text-xs text-amber-50/90 mt-0.5 truncate">
              Get guided Socratic hints without spoiling the answer
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAskNow}
          className="px-4 py-2 rounded-full bg-white text-stone-900 text-xs font-bold hover:bg-amber-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          Ask Now
        </button>
      </div>

      {/* AI Learning Hub Card */}
      <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-3.5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-indigo-950 via-[#1f133b] to-fuchsia-950 border border-pink-400/35 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(168,85,247,0.3)]">
            <Cpu className="w-7 h-7 text-pink-300" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white leading-tight">
              AI Learning Hub
            </h3>
            <p className="text-xs text-pink-200/80 mt-1">
              Universal Math &amp; Coding Solver · Binary Search · Hints-Only Mode
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAskNow}
          className="w-full py-2.5 rounded-full bg-white text-slate-950 text-xs font-bold hover:bg-pink-50 transition-colors cursor-pointer"
        >
          {runCompleted ? 'Review Session & Continue' : 'Continue Learning'}
        </button>
      </div>
    </section>
  );
}
