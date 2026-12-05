import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import type { ProblemId, RunState } from '../types';
import { HowToUseSection } from './HowToUseSection';
import { LearningJourneyCard } from './LearningJourneyCard';
import { StudyStreamHub } from './StudyStreamHub';

interface StudyHubPageProps {
  runState: RunState | null;
  activeProblemId: ProblemId;
  hasDraft: boolean;
  showHowToUse: boolean;
  onToggleHowToUse: () => void;
  onSelectProblemAndOpenWorkspace: (problemId: ProblemId) => void;
  onOpenTools: () => void;
  onOpenWorkspace: () => void;
  onInsertOutlineAndOpenWorkspace: () => void;
  focusSeconds: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
}

type FilterCategory = 'all' | 'missions' | 'algorithm' | 'complexity';

interface DirectoryItem {
  id: string;
  category: Exclude<FilterCategory, 'all'>;
  title: string;
  subtitle: string;
  detail: string;
  tags: Array<{ label: string; tone: 'amber' | 'cyan' | 'indigo' }>;
  problemId?: ProblemId;
}

const DIRECTORY_ITEMS: DirectoryItem[] = [
  {
    id: 'mission-custom-math',
    category: 'missions',
    title: 'Universal · Any Math Problem',
    subtitle: 'Open AI Solver for Algebra, Calculus, Geometry & Word Problems',
    detail: 'Guides with up to 3 progressive hints before unlocking the worked solution',
    tags: [
      { label: 'Universal Math', tone: 'cyan' },
      { label: 'Recommended Start', tone: 'amber' },
    ],
    problemId: 'custom_math',
  },
  {
    id: 'mission-custom-coding',
    category: 'missions',
    title: 'Universal · Any Coding Question',
    subtitle: 'Open AI Solver for DSA, Algorithms, Debugging, SQL & Big-O',
    detail: 'Guides with up to 3 progressive hints before unlocking the reference code',
    tags: [
      { label: 'Universal Coding', tone: 'indigo' },
      { label: 'All Languages', tone: 'cyan' },
    ],
    problemId: 'custom_coding',
  },
  {
    id: 'mission-31',
    category: 'missions',
    title: 'Problem 1 · Find Target 31',
    subtitle: 'Standard convergence trace in 3 inspections',
    detail: 'Array [3, 8, 12, 17, 23, 31, 38, 42, 56] · 0-indexed bounds',
    tags: [
      { label: 'Target 31', tone: 'amber' },
      { label: 'Binary Search', tone: 'indigo' },
    ],
    problemId: 'target_31',
  },
  {
    id: 'mission-8',
    category: 'missions',
    title: 'Problem 2 · Find Target 8',
    subtitle: 'Left-half shrinking with high = mid - 1',
    detail: 'Practice moving the upper bound cleanly without off-by-one slips',
    tags: [
      { label: 'Target 8', tone: 'amber' },
      { label: 'Left Search', tone: 'indigo' },
    ],
    problemId: 'target_8',
  },
  {
    id: 'mission-25',
    category: 'missions',
    title: 'Problem 3 · Absent Target 25',
    subtitle: 'Termination check when low > high',
    detail: 'Prove why the loop halts cleanly when the element is absent',
    tags: [
      { label: 'Target 25', tone: 'amber' },
      { label: 'Termination Rule', tone: 'cyan' },
    ],
    problemId: 'target_25',
  },
  {
    id: 'algo-bounds',
    category: 'algorithm',
    title: 'Midpoint & Range Halving',
    subtitle: 'mid = floor((low + high) / 2)',
    detail: 'Compare Array[mid] with target to discard half the array each step',
    tags: [
      { label: '0-Indexed', tone: 'cyan' },
      { label: 'Sorted Input', tone: 'indigo' },
    ],
  },
  {
    id: 'complexity-log',
    category: 'complexity',
    title: 'Time O(log n) · Space O(1)',
    subtitle: 'Iterative efficiency guarantee',
    detail: 'Each comparison eliminates roughly half of the remaining candidates',
    tags: [
      { label: 'O(log n)', tone: 'indigo' },
      { label: 'O(1) Iterative', tone: 'amber' },
    ],
  },
];

function getProblemTitle(problemId: ProblemId, customProblemText: string | null): {
  name: string;
  badge: string;
  note: string;
  detailLine: string;
} {
  if (problemId === 'custom_coding') {
    return {
      name: 'Universal Coding Solver',
      badge: 'Any Coding Question',
      note: customProblemText
        ? customProblemText
        : 'Enter any coding question for 3 progressive hints',
      detailLine: 'DSA · Algorithms · Debugging · SQL · Complexity Analysis',
    };
  }
  if (problemId === 'custom_math') {
    return {
      name: 'Universal Math Solver',
      badge: 'Any Math Problem',
      note: customProblemText
        ? customProblemText
        : 'Enter any math problem for 3 progressive hints',
      detailLine: 'Algebra · Calculus · Geometry · Probability · Word Problems',
    };
  }
  if (problemId === 'target_8') {
    return {
      name: 'Problem 2: Find Target 8',
      badge: 'Target 8',
      note: 'Left-half high = mid - 1 trace',
      detailLine: '[3, 8, 12, 17, 23, 31, 38, 42, 56]',
    };
  }
  if (problemId === 'target_25') {
    return {
      name: 'Problem 3: Absent Target 25',
      badge: 'Target 25',
      note: 'Verify low > high termination',
      detailLine: '[3, 8, 12, 17, 23, 31, 38, 42, 56]',
    };
  }
  return {
    name: 'Problem 1: Find Target 31',
    badge: 'Target 31',
    note: 'Core Binary Search trace',
    detailLine: '[3, 8, 12, 17, 23, 31, 38, 42, 56]',
  };
}

export function StudyHubPage({
  runState,
  activeProblemId,
  hasDraft,
  showHowToUse,
  onToggleHowToUse,
  onSelectProblemAndOpenWorkspace,
  onOpenTools,
  onOpenWorkspace,
  onInsertOutlineAndOpenWorkspace,
  focusSeconds,
  timerRunning,
  onToggleTimer,
  onResetTimer,
}: StudyHubPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('all');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DIRECTORY_ITEMS.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.tags.some((t) => t.label.toLowerCase().includes(q))
      );
    });
  }, [filterCategory, searchQuery]);

  const activeProblem = getProblemTitle(
    activeProblemId,
    runState?.customProblemText ?? null
  );
  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const runCompleted = runState?.runCompleted ?? false;

  return (
    <div className="space-y-6">
      {/* MediCare-Inspired Crisp Light & Royal Blue Study Directory */}
      <section
        aria-label="Study Directory & Mission Launcher"
        className="medicare-surface rounded-3xl p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
          <div>
            <p className="text-xs font-semibold text-blue-600">
              Page 1 · Study Directory & Overview
            </p>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
              Hello, Student! Choose your Math, Coding, or Algorithm path
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Solve any math or coding question with progressive hints, or practice Binary Search traces with the AI Study Coach.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenTools}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-700 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Page 2 · Tools & Analytics</span>
            </button>

            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Page 3 · Practice & AI Coach</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Crisp White Quick Action Pills */}
        <div className="flex flex-wrap gap-3 my-5">
          <button
            type="button"
            onClick={() => onSelectProblemAndOpenWorkspace('custom_math')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-blue-300 hover:border-blue-500 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Any Math Problem</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectProblemAndOpenWorkspace('custom_coding')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-indigo-300 hover:border-indigo-500 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Code2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Any Coding Question</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectProblemAndOpenWorkspace('target_31')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Target className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Practice Target 31</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectProblemAndOpenWorkspace('target_8')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Compass className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Try Target 8</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectProblemAndOpenWorkspace('target_25')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Cpu className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Absent Target 25</span>
          </button>

          <button
            type="button"
            onClick={onInsertOutlineAndOpenWorkspace}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 shadow-sm text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Bot className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>Draft Outline in Coach</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Directory: Search + Filter Tabs + Crisp White Cards */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search missions, bounds, midpoint formula, or complexity..."
                aria-label="Search Binary Search study directory"
                className="w-full rounded-2xl bg-white border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter study topics">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'missions', label: 'Missions' },
                  { id: 'algorithm', label: 'Algorithm' },
                  { id: 'complexity', label: 'Complexity' },
                ] as const
              ).map((tab) => {
                const selected = filterCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setFilterCategory(tab.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-50 border-blue-400 text-blue-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {filteredItems.map((item) => {
                const isMission = Boolean(item.problemId);
                const isActiveMission =
                  item.problemId !== undefined &&
                  item.problemId === activeProblemId;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl bg-white border p-4 shadow-sm transition-all ${
                      isActiveMission
                        ? 'border-blue-500 ring-1 ring-blue-500/30'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
                          {isMission ? (
                            <Target className="w-5 h-5" aria-hidden="true" />
                          ) : (
                            <BookOpen className="w-5 h-5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900">
                            {item.title}
                          </h3>
                          <p className="text-xs font-medium text-slate-600 mt-0.5">
                            {item.subtitle}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {item.detail}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          item.problemId
                            ? onSelectProblemAndOpenWorkspace(item.problemId)
                            : onOpenWorkspace()
                        }
                        className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {item.problemId ? 'Launch Mission →' : 'Practice Now →'}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
                      {item.tags.map((tag) => (
                        <span
                          key={tag.label}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                            tag.tone === 'amber'
                              ? 'bg-amber-100/80 text-amber-800'
                              : tag.tone === 'cyan'
                                ? 'bg-cyan-100/80 text-cyan-800'
                                : 'bg-indigo-100/80 text-indigo-800'
                          }`}
                        >
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}

              {filteredItems.length === 0 && (
                <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-sm text-slate-500">
                  No matching topics found. Try clearing your search filter.
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Royal Blue Active Session Card + Checkpoint List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="medicare-blue-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-blue-100">
                      Active Session
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug">
                      {activeProblem.name}
                    </h3>
                    <p className="text-xs text-blue-100 mt-0.5 font-mono">
                      {activeProblem.badge} · Turns {turnCount}/{maxTurns} · Hints{' '}
                      {hintCount}/{maxHints}
                    </p>
                  </div>
                </div>
              </div>

              <div className="medicare-blue-inner rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {runCompleted
                      ? 'Session Complete · Summary Ready'
                      : activeProblem.note}
                  </div>
                  <div className="text-xs text-blue-100 mt-0.5 font-mono truncate">
                    {activeProblem.detailLine}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="px-3.5 py-2 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold shrink-0 cursor-pointer shadow-sm"
                >
                  Continue →
                </button>
              </div>
            </div>

            {/* Session Explanation Checklist Card (matching "My illness history" list styling) */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {activeProblemId === 'custom_coding'
                    ? 'Hints-First Coding Checklist'
                    : activeProblemId === 'custom_math'
                      ? 'Hints-First Reasoning Checklist'
                      : '5-Point Mastery Checklist'}
                </h3>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Open Coach
                </button>
              </div>

              <div className="space-y-2.5">
                {(activeProblemId === 'custom_coding'
                  ? [
                      {
                        title: '1. Clarify Inputs & Edge Cases',
                        subtitle: 'Define constraints, data types, and boundary inputs',
                      },
                      {
                        title: '2. Apply 3 Progressive Hints',
                        subtitle: 'Pattern → Logic / Bug nudge → Near-completion',
                      },
                      {
                        title: '3. Full Code Unlocks at 3/3',
                        subtitle: 'Reference code & Big-O unlock after all hints',
                      },
                    ]
                  : activeProblemId === 'custom_math'
                    ? [
                        {
                          title: '1. State Given & Goal',
                          subtitle: 'List known values, variables, or equations',
                        },
                        {
                          title: '2. Apply 3 Progressive Hints',
                          subtitle: 'Setup → Intermediate step → Final check',
                        },
                        {
                          title: '3. Full Solution Unlocks at 3/3',
                          subtitle: 'Complete derivation stays hidden until all hints are used',
                        },
                      ]
                    : [
                        {
                          title: 'Initial Bounds (low & high)',
                          subtitle: '0-indexed start at 0 and 8',
                        },
                        {
                          title: 'Mid Index & Array[mid] Trace',
                          subtitle: 'floor((low + high) / 2) every step',
                        },
                        {
                          title: 'Pointer Updates & Inspection Count',
                          subtitle: 'Explain low = mid + 1 or high = mid - 1',
                        },
                      ]
                ).map((row) => (
                  <div
                    key={row.title}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5"
                  >
                    <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">
                        {row.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.subtitle}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How to Use Guide */}
      <HowToUseSection isOpen={showHowToUse} onToggle={onToggleHowToUse} />

      {/* StudyStream Focus Room & 4 Gradient Action Cards */}
      <StudyStreamHub
        runState={runState}
        problemId={activeProblemId}
        hasDraft={hasDraft}
        onStartWorking={onOpenWorkspace}
        onInsertOutline={onInsertOutlineAndOpenWorkspace}
        onFocusCoach={onOpenWorkspace}
        focusSeconds={focusSeconds}
        timerRunning={timerRunning}
        onToggleTimer={onToggleTimer}
        onResetTimer={onResetTimer}
      />

      {/* Plum-Rose Learning Journey + Warm Amber Ask AI Mentor + AI Learning Hub */}
      <LearningJourneyCard
        runState={runState}
        problemId={activeProblemId}
        onAskNow={onOpenWorkspace}
        onViewCoach={onOpenWorkspace}
      />
    </div>
  );
}
