import { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { ProblemId, RunState } from '../types';

interface StudyStreamHubProps {
  runState: RunState | null;
  problemId: ProblemId;
  hasDraft: boolean;
  onStartWorking: () => void;
  onInsertOutline: () => void;
  onFocusCoach: () => void;
  focusSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
}

const PINNABLE_RULES = [
  'Array must be sorted ascending',
  '0-indexed: low = 0, high = n - 1',
  'mid = floor((low + high) / 2)',
  'mid < target → low = mid + 1',
  'mid > target → high = mid - 1',
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getProblemLabel(problemId: ProblemId): string {
  if (problemId === 'custom_coding') return 'Any Coding Question';
  if (problemId === 'custom_math') return 'Any Math Problem';
  if (problemId === 'target_8') return 'Target 8';
  if (problemId === 'target_25') return 'Target 25';
  return 'Target 31';
}

export function StudyStreamHub({
  runState,
  problemId,
  hasDraft,
  onStartWorking,
  onInsertOutline,
  onFocusCoach,
  focusSeconds,
  timerRunning,
  onToggleTimer,
  onResetTimer,
}: StudyStreamHubProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [showPins, setShowPins] = useState(false);
  const [pinnedRules, setPinnedRules] = useState<number[]>([2, 3]);

  const toggleRulePin = (idx: number) => {
    setPinnedRules((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const runCompleted = runState?.runCompleted ?? false;
  const problemLabel = getProblemLabel(problemId);

  return (
    <section
      aria-label="StudyStream Focus Hub"
      className="aura-card rounded-2xl px-5 py-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="text-sm font-semibold text-white">
              StudyStream Focus Room
            </h2>
            <span className="text-xs font-medium text-sky-300">
              Deep-focus toolkit for {problemLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isOpen ? 'Hide Focus Room' : 'Show Focus Room'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            {/* Focus Room Hero Card */}
            <div className="xl:col-span-4 studystream-focus-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-indigo-300">
                    Focus Room 1
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {problemId === 'custom_coding'
                      ? 'Coding Problem Sprint'
                      : problemId === 'custom_math'
                        ? 'Math Problem Sprint'
                        : 'Binary Search Sprint'}
                  </h3>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-300">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span>
                      {runCompleted
                        ? 'Session complete · review summary'
                        : timerRunning
                          ? `Deep focus active · ${formatTimer(focusSeconds)}`
                          : `Ready · ${formatTimer(focusSeconds)} timer`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onStartWorking}
                  title="Open Practice & AI Coach"
                  aria-label="Open Practice and AI Coach"
                  className="w-10 h-10 rounded-full bg-white text-indigo-950 flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer shadow-md"
                >
                  <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleTimer}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/25 border border-indigo-300/35 text-indigo-100 hover:bg-indigo-500/40 cursor-pointer"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pause {formatTimer(focusSeconds)}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Start Timer</span>
                      </>
                    )}
                  </button>

                  {focusSeconds !== 15 * 60 && (
                    <button
                      type="button"
                      onClick={onResetTimer}
                      aria-label="Reset focus timer"
                      className="p-1.5 rounded-full text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onStartWorking}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer"
                >
                  Start Working
                </button>
              </div>
            </div>

            {/* 4 StudyStream Vibrant Gradient Cards */}
            <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Card 1: Cyan-Blue Focus Timer */}
              <button
                type="button"
                onClick={onToggleTimer}
                className="studystream-tile-cyan rounded-2xl p-4 text-left flex flex-col justify-between min-h-[146px] hover:brightness-110 transition-all cursor-pointer shadow-lg"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-full bg-white text-sky-600 flex items-center justify-center shadow-sm">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-mono font-semibold text-white/95 tabular-nums">
                    {formatTimer(focusSeconds)}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-white leading-snug">
                    Set daily study sprint
                  </div>
                  <p className="text-xs text-sky-50/85 mt-1 leading-relaxed">
                    {timerRunning
                      ? 'Timer running — click to pause.'
                      : 'Stay on track with a 15-min focus block.'}
                  </p>
                </div>
              </button>

              {/* Card 2: Purple-Magenta Detailed Session Summary */}
              <button
                type="button"
                onClick={onFocusCoach}
                className="studystream-tile-magenta rounded-2xl p-4 text-left flex flex-col justify-between min-h-[146px] hover:brightness-110 transition-all cursor-pointer shadow-lg"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-full bg-white text-fuchsia-600 flex items-center justify-center shadow-sm">
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-mono font-semibold text-white/95 tabular-nums">
                    {turnCount}/{maxTurns}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-white leading-snug">
                    Detailed session summary
                  </div>
                  <p className="text-xs text-pink-50/85 mt-1 leading-relaxed">
                    Hints used: {hintCount}/{maxHints} ·{' '}
                    {runCompleted ? 'Summary ready.' : 'Open AI coach.'}
                  </p>
                </div>
              </button>

              {/* Card 3: Indigo-Violet Quick 5-Step Draft */}
              <button
                type="button"
                onClick={onInsertOutline}
                disabled={runCompleted}
                className="studystream-tile-indigo rounded-2xl p-4 text-left flex flex-col justify-between min-h-[146px] hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer shadow-lg"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-full bg-white text-indigo-600 flex items-center justify-center shadow-sm">
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-mono font-semibold text-white/95 tabular-nums">
                    {hasDraft ? '1/1' : '0/1'}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-white leading-snug">
                    Send quick 5-step trace
                  </div>
                  <p className="text-xs text-indigo-100/85 mt-1 leading-relaxed">
                    Load structured outline and open AI Coach.
                  </p>
                </div>
              </button>

              {/* Card 4: Blue-Violet Pinned Concepts */}
              <button
                type="button"
                onClick={() => setShowPins((prev) => !prev)}
                className="studystream-tile-sky rounded-2xl p-4 text-left flex flex-col justify-between min-h-[146px] hover:brightness-110 transition-all cursor-pointer shadow-lg"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-sm">
                    <Pin className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-mono font-semibold text-white/95 tabular-nums">
                    {pinnedRules.length}/{PINNABLE_RULES.length}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-white leading-snug">
                    Pin key algorithm rules
                  </div>
                  <p className="text-xs text-blue-50/85 mt-1 leading-relaxed">
                    {showPins
                      ? 'Hide quick rule bookmarks.'
                      : 'Pin formulas you want handy.'}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Expandable Pinned Rules Strip */}
          {showPins && (
            <div className="rounded-xl bg-[#0D0C1D] border border-indigo-400/25 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-semibold text-sky-300">
                  Pinned Binary Search Rules (click to toggle)
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {pinnedRules.length} pinned
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {PINNABLE_RULES.map((rule, idx) => {
                  const isPinned = pinnedRules.includes(idx);
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => toggleRulePin(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        isPinned
                          ? 'bg-indigo-600/35 border-sky-400/60 text-white'
                          : 'bg-[#15142A] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Pin
                        className={`w-3 h-3 ${
                          isPinned ? 'text-sky-300' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono">{rule}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
