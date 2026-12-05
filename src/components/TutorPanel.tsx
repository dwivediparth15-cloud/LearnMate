import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  FileText,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import type {
  ChatMessage,
  RunState,
  TutorStatus,
  UnderstandingLevel,
} from '../types';

const RobotFace3D = lazy(() =>
  import('./RobotFace3D').then((module) => ({ default: module.RobotFace3D }))
);

interface TutorPanelProps {
  runState: RunState | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  isSubmitting: boolean;
  isInitializing: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onRetryLast?: () => void;
  canRetry: boolean;
}

const STRUCTURED_OUTLINE_TEMPLATE = `1. Initial bounds: low = , high = 
2. Iteration 1: mid = , Array[mid] = , update: 
3. Iteration 2: mid = , Array[mid] = , update: 
4. Final index / termination: 
5. Total middle elements inspected: `;

const MATH_OUTLINE_TEMPLATE = `1. Given & Unknown: 
2. Formula / Strategy: 
3. Step-by-step Work: 
4. Final Answer & Verification: `;

const CODING_OUTLINE_TEMPLATE = `1. Inputs, Outputs & Edge Cases: 
2. Approach & Data Structure: 
3. Code / Pseudocode: 
4. Time & Space Complexity: `;

function getTargetNumber(runState: RunState | null): number {
  if (runState?.problemId === 'target_8') return 8;
  if (runState?.problemId === 'target_25') return 25;
  return 31;
}

function getTutorLabel(msg: ChatMessage): {
  label: string;
  colorClass: string;
  Icon: typeof Lightbulb;
} {
  const status: TutorStatus | undefined = msg.status;
  switch (status) {
    case 'hint':
      return {
        label: `Hint ${msg.hintNumber ?? ''}`.trim(),
        colorClass: 'text-pink-400',
        Icon: Lightbulb,
      };
    case 'clarification':
      return {
        label: 'Clarification Question',
        colorClass: 'text-fuchsia-300',
        Icon: HelpCircle,
      };
    case 'summary':
      return {
        label: 'Understanding Summary',
        colorClass: 'text-pink-400',
        Icon: CheckCircle2,
      };
    case 'solution':
      return {
        label: 'Worked Solution',
        colorClass: 'text-pink-400',
        Icon: Eye,
      };
    case 'redirect':
    default:
      return {
        label: 'Study Tip',
        colorClass: 'text-pink-400',
        Icon: MessageSquare,
      };
  }
}

function getUnderstandingBadge(level: UnderstandingLevel): {
  Icon: typeof Award;
  colorClass: string;
  surfaceClass: string;
} {
  switch (level) {
    case 'Demonstrated Understanding':
      return {
        Icon: Award,
        colorClass: 'text-fuchsia-200',
        surfaceClass: 'bg-fuchsia-950/50 border-fuchsia-400/50',
      };
    case 'Developing':
      return {
        Icon: TrendingUp,
        colorClass: 'text-pink-200',
        surfaceClass: 'bg-pink-950/45 border-pink-400/50',
      };
    case 'Getting Started':
    default:
      return {
        Icon: Compass,
        colorClass: 'text-purple-200',
        surfaceClass: 'bg-purple-950/50 border-purple-400/50',
      };
  }
}

export function TutorPanel({
  runState,
  draft,
  onDraftChange,
  onSubmit,
  onShowSolution,
  onStartNewRun,
  isSubmitting,
  isInitializing,
  errorMessage,
  onDismissError,
  onRetryLast,
  canRetry,
}: TutorPanelProps) {
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, string>>({});

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [runState?.conversationHistory.length, runState?.runCompleted, isSubmitting]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isSubmitting && !isInitializing && runState && !runState.runCompleted) {
      onSubmit();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isSubmitting && !isInitializing && runState && !runState.runCompleted) {
        onSubmit();
      }
    }
  };

  const handleInsertOutline = () => {
    if (isSubmitting || isInitializing || !runState || runState.runCompleted) {
      return;
    }
    const template =
      runState.problemId === 'custom_coding'
        ? CODING_OUTLINE_TEMPLATE
        : runState.problemId === 'custom_math'
          ? MATH_OUTLINE_TEMPLATE
          : STRUCTURED_OUTLINE_TEMPLATE;
    const nextDraft =
      draft.trim().length === 0 ? template : `${draft.trimEnd()}\n\n${template}`;
    onDraftChange(nextDraft);
  };

  const handleAppendSnippet = (snippet: string) => {
    if (isSubmitting || isInitializing || !runState || runState.runCompleted) {
      return;
    }
    const nextDraft =
      draft.trim().length === 0 ? snippet : `${draft.trimEnd()}\n${snippet}`;
    onDraftChange(nextDraft);
    const el = document.getElementById('learner-response') as HTMLTextAreaElement | null;
    el?.focus();
  };

  const handleScrollToGuide = () => {
    const guide = document.querySelector('[aria-label="Binary Search Study Guide"]');
    guide?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSpeakMessage = (id: string, content: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleReaction = (id: string, emoji: string) => {
    setReactions((prev) => ({
      ...prev,
      [id]: prev[id] === emoji ? '' : emoji,
    }));
  };

  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const hintsRemaining = Math.max(0, maxHints - hintCount);
  const solutionUnlocked = hintCount >= maxHints;
  const isCustomMath = (runState?.problemId ?? 'custom_math') === 'custom_math';
  const isCustomCoding = runState?.problemId === 'custom_coding';
  const isCustomMode = isCustomMath || isCustomCoding;
  const clarificationUsed = runState?.clarificationUsed ?? false;
  const runCompleted = runState?.runCompleted ?? false;
  const messages = runState?.conversationHistory ?? [];
  const activeTarget = getTargetNumber(runState);
  const stepNumbers = Array.from({ length: Math.min(maxTurns, 4) }, (_, idx) => idx + 1);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="AI Study Coach Workspace"
        className="aura-card rounded-2xl flex flex-col min-h-[680px] lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] overflow-hidden"
      >
        {/* Top Chat Header */}
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#101017]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full aura-gradient-bg text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">AI Study Coach</h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-pink-400 tabular-nums">
                <span>
                  {isCustomCoding
                    ? 'Any Coding Question'
                    : isCustomMath
                      ? 'Any Math Problem'
                      : `Target ${activeTarget}`}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>
                  Turns {turnCount}/{maxTurns}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>
                  Hints {hintCount}/{maxHints}
                </span>
                {!isCustomMode && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span>
                      {clarificationUsed ? 'Clarification Used' : 'Clarification Ready'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!runCompleted ? (
              <button
                type="button"
                onClick={onShowSolution}
                disabled={
                  isSubmitting || isInitializing || !runState || !solutionUnlocked
                }
                title={
                  solutionUnlocked
                    ? 'All hints used — reveal the full worked solution'
                    : `Use all ${maxHints} progressive hints to unlock the worked solution (${hintsRemaining} remaining)`
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  solutionUnlocked
                    ? 'text-white bg-[#231830] border border-pink-400/65 hover:border-pink-400 cursor-pointer'
                    : 'text-slate-400 bg-[#181822] border border-white/10 opacity-75 cursor-not-allowed'
                }`}
              >
                {solutionUnlocked ? (
                  <>
                    <Eye className="w-3.5 h-3.5 text-pink-400" aria-hidden="true" />
                    <span>Show Solution</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>
                      Solution Locked ({hintCount}/{maxHints} hints)
                    </span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartNewRun}
                disabled={isInitializing}
                className="aura-gradient-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start New Run</span>
              </button>
            )}
          </div>
        </div>

        {/* 3D Robotic Face + Attempt Tracker Strip */}
        <div className="px-6 py-3.5 bg-[#0C0C12] border-b border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5">
            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="w-full h-40 sm:h-44 rounded-2xl bg-[#0B0B11] border border-white/10"
                />
              }
            >
              <RobotFace3D
                isThinking={isSubmitting}
                runCompleted={runCompleted}
                turnCount={turnCount}
              />
            </Suspense>
          </div>

          <div className="sm:col-span-7 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-pink-400">
                {isSubmitting
                  ? isCustomCoding
                    ? 'Analyzing your coding approach...'
                    : isCustomMath
                      ? 'Analyzing your math reasoning...'
                      : 'Analyzing your Binary Search explanation...'
                  : runCompleted
                    ? 'Session complete — review your summary below'
                    : solutionUnlocked
                      ? 'All 3 hints used — solve or click Show Solution'
                      : `Hints only until all ${maxHints} hints are used (${hintsRemaining} left)`}
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {stepNumbers.map((step) => {
                const isDone = turnCount >= step;
                const isCurrent = !runCompleted && turnCount + 1 === step;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border px-2.5 py-2 text-xs ${
                      isDone
                        ? 'bg-fuchsia-950/45 border-pink-400/50 text-pink-200 font-medium'
                        : isCurrent
                          ? 'bg-[#1B1726] border-pink-400 text-white font-semibold'
                          : 'bg-[#121219] border-white/10 text-slate-500'
                    }`}
                  >
                    <div className="text-[10px] text-pink-400">
                      Turn {step}
                    </div>
                    <div className="mt-0.5">
                      {isDone ? 'Done' : isCurrent ? 'Active' : 'Next'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Conversation Feed & Completion Panel */}
        <div
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
          role="log"
          aria-label="Tutor conversation"
          aria-live="polite"
          aria-relevant="additions"
        >
          {isInitializing && !runState ? (
            <div className="flex items-center gap-2.5 text-sm text-slate-300 py-8 justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-pink-400" aria-hidden="true" />
              <span>Setting up your study session...</span>
            </div>
          ) : (
            <>
              {/* Initial Welcome Message */}
              <div className="bg-[#181822] border border-white/10 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-pink-400 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>LearnMate Coach</span>
                </div>
                {isCustomCoding ? (
                  <p className="text-sm leading-relaxed text-slate-200">
                    {runState?.customProblemText ? (
                      <>
                        Working on:{' '}
                        <span className="font-semibold text-pink-300 whitespace-pre-wrap break-words">
                          {runState.customProblemText}
                        </span>
                        . Share your approach, pseudocode, or code attempt below!
                        I will guide you with{' '}
                        <span className="font-semibold text-white">
                          {maxHints} progressive hints
                        </span>{' '}
                        and keep the full code solution locked until all{' '}
                        {maxHints} hints are used.
                      </>
                    ) : (
                      <>
                        Enter any coding question in the Problem Studio on the
                        left—or paste it directly below (DSA, Algorithms,
                        Debugging, SQL, or Complexity Analysis in any language).
                        I will give{' '}
                        <span className="font-semibold text-white">
                          only progressive hints
                        </span>{' '}
                        until all {maxHints} hints are used.
                      </>
                    )}
                  </p>
                ) : isCustomMath ? (
                  <p className="text-sm leading-relaxed text-slate-200">
                    {runState?.customProblemText ? (
                      <>
                        Working on:{' '}
                        <span className="font-semibold text-pink-300">
                          {runState.customProblemText}
                        </span>
                        . Share your first step or attempt below! I will guide
                        you with{' '}
                        <span className="font-semibold text-white">
                          {maxHints} progressive hints
                        </span>{' '}
                        and keep the full solution locked until all {maxHints}{' '}
                        hints are used.
                      </>
                    ) : (
                      <>
                        Enter any mathematical problem in the Problem Studio on
                        the left—or type it directly below (Algebra, Calculus,
                        Geometry, Probability, or Word Problems). I will give{' '}
                        <span className="font-semibold text-white">
                          only progressive hints
                        </span>{' '}
                        until all {maxHints} hints are used.
                      </>
                    )}
                  </p>
                ) : (
                  <p className="text-sm leading-relaxed text-slate-200">
                    Explain in your own words how Binary Search checks for{' '}
                    <code className="font-mono font-semibold text-pink-400">
                      {activeTarget}
                    </code>{' '}
                    in the sorted array. Cover all 5 points—I will guide you
                    with{' '}
                    <span className="font-semibold text-white">
                      up to {maxHints} progressive hints
                    </span>{' '}
                    and keep the full worked solution locked until all{' '}
                    {maxHints} hints are used.
                  </p>
                )}
              </div>

              {/* Conversation Messages */}
              {messages.map((msg) => {
                if (msg.role === 'learner') {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="flex justify-end"
                    >
                      <div className="max-w-[88%] aura-gradient-bg text-white rounded-2xl rounded-br-sm px-4 py-3 shadow-[0_10px_24px_-8px_rgba(217,70,239,0.5)]">
                        <div className="flex items-center justify-between gap-3 text-[11px] text-pink-100 mb-1">
                          <span className="font-semibold">You</span>
                          <span className="font-mono tabular-nums">
                            Turn {msg.turnNumber}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                      </div>
                    </motion.div>
                  );
                }

                const meta = getTutorLabel(msg);
                const MetaIcon = meta.Icon;
                const isCopied = copiedId === msg.id;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex justify-start gap-3 items-end"
                  >
                    <div className="w-7 h-7 rounded-full aura-gradient-bg text-white flex items-center justify-center shrink-0 mb-1">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="max-w-[88%] bg-[#181822] border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${meta.colorClass}`}
                        >
                          <MetaIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                        {msg.turnNumber > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="text-pink-400 font-mono tabular-nums">
                              Turn {msg.turnNumber}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-pink-300 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                            <button
                              type="button"
                              onClick={() => handleSpeakMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-pink-300 cursor-pointer"
                            >
                              {speakingId === msg.id ? (
                                <>
                                  <Square className="w-3 h-3 text-pink-400" aria-hidden="true" />
                                  <span className="text-pink-300">Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                                  <span>Listen</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] text-slate-800 shadow-sm">
                          {[
                            { id: 'aha', emoji: '💡', title: 'Got it' },
                            { id: 'helpful', emoji: '👍', title: 'Helpful hint' },
                            { id: 'tricky', emoji: '🤔', title: 'Need to think' },
                          ].map((r) => {
                            const active = reactions[msg.id] === r.id;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                title={r.title}
                                aria-label={r.title}
                                aria-pressed={active}
                                onClick={() => handleToggleReaction(msg.id, r.id)}
                                className={`px-1 rounded-full transition-transform cursor-pointer ${
                                  active
                                    ? 'bg-pink-200 scale-110'
                                    : 'opacity-75 hover:opacity-100'
                                }`}
                              >
                                {r.emoji}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {/* Loading Indicator while Gemini evaluates */}
              {isSubmitting && (
                <div
                  className="flex items-center gap-2.5 text-sm text-pink-300 bg-[#181822] border border-pink-400/30 rounded-2xl px-4 py-3"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className="w-4 h-4 animate-spin text-pink-400 shrink-0" aria-hidden="true" />
                  <span>Reviewing your explanation...</span>
                </div>
              )}

              {/* API Error Banner */}
              {errorMessage && (
                <div
                  className="bg-rose-950/60 border border-rose-400/45 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  role="alert"
                >
                  <div className="flex items-start gap-2.5 text-sm text-rose-100">
                    <AlertTriangle
                      className="w-4 h-4 text-pink-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canRetry && onRetryLast && (
                      <button
                        type="button"
                        onClick={onRetryLast}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#1F1624] border border-white/20 rounded-full hover:border-pink-400 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onDismissError}
                      className="px-3 py-1.5 text-xs font-medium text-pink-300 hover:text-pink-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* Custom Math / Coding Worked Solution Card (when unlocked after all hints) */}
              {runCompleted &&
                runState?.solutionRevealed &&
                runState.customWorkedSolution && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border border-pink-400/35 rounded-2xl overflow-hidden bg-[#121219]"
                  >
                    <div className="bg-[#181822] px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">
                        Complete Worked Solution
                      </h3>
                      <span className="text-xs text-pink-400 font-mono font-medium">
                        Unlocked after {maxHints}/{maxHints} hints
                      </span>
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="text-xs text-slate-300 whitespace-pre-wrap break-words">
                        <span className="font-semibold text-pink-300">
                          Problem:{' '}
                        </span>
                        {runState.customWorkedSolution.problemStatement}
                      </div>
                      <ol className="space-y-2 text-sm text-slate-200 list-decimal list-inside">
                        {runState.customWorkedSolution.steps.map((step, i) => (
                          <li key={i} className="leading-relaxed pl-1">
                            {step}
                          </li>
                        ))}
                      </ol>

                      {runState.customWorkedSolution.codeSolution && (
                        <div className="rounded-xl border border-white/15 bg-[#09090f] overflow-hidden">
                          <div className="flex items-center justify-between px-3.5 py-2 bg-[#161522] border-b border-white/10">
                            <span className="text-[11px] font-mono font-semibold text-pink-300">
                              {runState.customWorkedSolution.language || 'Reference Code'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyMessage(
                                  'worked-code-solution',
                                  runState.customWorkedSolution?.codeSolution ?? ''
                                )
                              }
                              className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-pink-300 cursor-pointer"
                            >
                              {copiedId === 'worked-code-solution' ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                                  <span>Copied Code</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" aria-hidden="true" />
                                  <span>Copy Code</span>
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="p-3.5 text-xs font-mono text-slate-100 overflow-x-auto leading-relaxed">
                            <code>{runState.customWorkedSolution.codeSolution}</code>
                          </pre>
                        </div>
                      )}

                      {(runState.customWorkedSolution.timeComplexity ||
                        runState.customWorkedSolution.spaceComplexity) && (
                        <div className="flex flex-wrap gap-2 text-xs font-mono">
                          {runState.customWorkedSolution.timeComplexity && (
                            <span className="px-2.5 py-1 rounded-lg bg-[#1A1624] border border-pink-400/35 text-pink-200">
                              Time: {runState.customWorkedSolution.timeComplexity}
                            </span>
                          )}
                          {runState.customWorkedSolution.spaceComplexity && (
                            <span className="px-2.5 py-1 rounded-lg bg-[#1A1624] border border-indigo-400/35 text-indigo-200">
                              Space: {runState.customWorkedSolution.spaceComplexity}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="rounded-xl bg-fuchsia-950/40 border border-pink-400/45 px-3.5 py-2.5 text-sm font-semibold text-pink-200">
                        Final Answer: {runState.customWorkedSolution.finalAnswer}
                      </div>
                    </div>
                  </motion.div>
                )}

              {/* Worked Reference Solution Table (when revealed) */}
              {runCompleted &&
                runState?.solutionRevealed &&
                runState.referenceSolution && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border border-white/15 rounded-2xl overflow-hidden bg-[#121219]"
                  >
                    <div className="bg-[#181822] px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">
                        Worked Trace Table
                      </h3>
                      <span className="text-xs text-pink-400 font-mono tabular-nums font-medium">
                        Target: {runState.referenceSolution.target} ·{' '}
                        {runState.referenceSolution.searchSuccessful
                          ? `Index: ${runState.referenceSolution.foundAtIndex}`
                          : 'Absent (low > high)'}{' '}
                        · {runState.referenceSolution.middleElementsInspected}{' '}
                        inspections
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-pink-400 bg-[#14141D] font-mono">
                            <th className="py-2.5 px-3 font-medium">Iter</th>
                            <th className="py-2.5 px-3 font-medium text-right">
                              Low
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right">
                              High
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right">
                              Mid
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right">
                              Array[Mid]
                            </th>
                            <th className="py-2.5 px-3 font-medium">Decision</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 bg-[#0E0E14]">
                          {runState.referenceSolution.steps.map((step) => (
                            <tr key={step.iteration}>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-200">
                                {step.iteration}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-300">
                                {step.low}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-300">
                                {step.high}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-pink-400">
                                {step.mid}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-white">
                                {step.value}
                              </td>
                              <td className="py-2.5 px-3 text-slate-200">
                                {step.decision}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}

              {/* Completion Panel — Understanding Summary */}
              {runCompleted && runState?.summary && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="border border-white/15 rounded-2xl p-5 bg-[#14141D] space-y-4"
                  aria-label="Understanding Summary"
                >
                  {(() => {
                    const badge = getUnderstandingBadge(runState.summary.level);
                    const BadgeIcon = badge.Icon;
                    return (
                      <div
                        className={`flex items-start gap-3 p-4 rounded-xl border ${badge.surfaceClass}`}
                      >
                        <BadgeIcon
                          className={`w-5 h-5 shrink-0 mt-0.5 ${badge.colorClass}`}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="text-xs font-medium text-pink-400">
                            Your Understanding Summary
                          </div>
                          <h3
                            className={`text-base font-bold mt-0.5 ${badge.colorClass}`}
                          >
                            {runState.summary.level}
                          </h3>
                          <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">
                            {runState.summary.rationale}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 gap-4 pt-1">
                    <div>
                      <h4 className="text-xs font-semibold text-pink-400 mb-1.5">
                        Concepts You Understood
                      </h4>
                      <ul className="space-y-1 text-sm text-slate-200 list-disc list-inside">
                        {runState.summary.understoodConcepts.map((item, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="border-t border-white/10 pt-3">
                      <h4 className="text-xs font-semibold text-pink-400 mb-1">
                        Observed Gap or Misconception
                      </h4>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {runState.summary.observedGap}
                      </p>
                    </div>

                    <div className="border-t border-white/10 pt-3">
                      <h4 className="text-xs font-semibold text-pink-400 mb-1 flex items-center gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Recommended Next Study Step</span>
                      </h4>
                      <p className="text-sm text-fuchsia-200 leading-relaxed">
                        {runState.summary.nextStep}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex justify-end">
                    <button
                      type="button"
                      onClick={onStartNewRun}
                      className="aura-gradient-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Start New Run</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Sleek Dark Pill-Inspired Composer + Suggested Action Chips */}
        {!runCompleted && (
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-white/10 p-4 sm:p-5 bg-[#0D0D13]"
          >
            <div className="mb-3">
              <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                Suggested
              </div>
              <div className="flex flex-wrap gap-1.5">
                {isCustomCoding ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Inputs, Outputs & Edge Cases: ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Clarify Edge Cases
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Approach & Data Structure: ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      State Approach
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('My code / logic:\n')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Check My Code
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Time Complexity: O(), Space Complexity: O()')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Complexity
                    </button>
                    <button
                      type="button"
                      onClick={handleScrollToGuide}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-pink-300 hover:border-pink-400/60 hover:text-pink-200 cursor-pointer transition-colors"
                    >
                      View Coding Guide
                    </button>
                  </>
                ) : isCustomMath ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Given: ... Need to find: ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Identify Given
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Formula / Method I will use: ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      State Formula
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('My current step / answer: ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Check My Step
                    </button>
                    <button
                      type="button"
                      onClick={handleScrollToGuide}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-pink-300 hover:border-pink-400/60 hover:text-pink-200 cursor-pointer transition-colors"
                    >
                      View Math Guide
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet('Initial bounds: low = , high = ')
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Check Initial Bounds
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet(
                          'Iteration 1: mid = floor((low + high) / 2) = , Array[mid] = '
                        )
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Trace Mid Formula
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAppendSnippet(
                          'Final index: , middle elements inspected: '
                        )
                      }
                      disabled={isSubmitting || isInitializing || !runState}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-slate-200 hover:border-pink-400/60 hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Final Index & Count
                    </button>
                    <button
                      type="button"
                      onClick={handleScrollToGuide}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#181728] border border-white/15 text-pink-300 hover:border-pink-400/60 hover:text-pink-200 cursor-pointer transition-colors"
                    >
                      View Study Guide
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label
                htmlFor="learner-response"
                className="text-xs font-medium text-pink-400"
              >
                {isCustomCoding
                  ? 'Your Coding Question, Approach, or Code Attempt'
                  : isCustomMath
                    ? 'Your Math Step, Problem, or Answer'
                    : 'Your Explanation (cover all 5 points)'}
              </label>

              <button
                type="button"
                onClick={handleInsertOutline}
                disabled={isSubmitting || isInitializing || !runState}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-fuchsia-300 hover:text-pink-300 disabled:opacity-50 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isCustomCoding
                    ? 'Insert 4-Step Coding Outline'
                    : isCustomMath
                      ? 'Insert 4-Step Math Outline'
                      : 'Insert 5-Step Template'}
                </span>
              </button>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#13131B] p-3 focus-within:border-pink-400/70 transition-colors">
              <textarea
                id="learner-response"
                rows={isCustomCoding ? 4 : 3}
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting || isInitializing || !runState}
                placeholder={
                  isCustomCoding
                    ? 'Paste a coding question, explain your algorithm, or submit code for a hint...'
                    : isCustomMath
                      ? 'Enter a math problem or share your solution step for a hint...'
                      : 'Send your Binary Search trace...'
                }
                className={`w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none resize-y min-h-[80px] ${
                  isCustomCoding ? 'font-mono text-xs sm:text-sm' : ''
                }`}
              />

              <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-pink-400 tabular-nums font-mono">
                  Ctrl+Enter to submit · Turn{' '}
                  {Math.min(turnCount + 1, maxTurns)}/{maxTurns}
                </span>

                <button
                  type="submit"
                  disabled={isSubmitting || isInitializing || !runState}
                  className="aura-gradient-btn inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-full disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Thinking...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Submit Answer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </MotionConfig>
  );
}
