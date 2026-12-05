import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  ClipboardCopy,
  Code2,
  Eraser,
  Lock,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import type { ProblemId } from '../types';

const ARRAY_VALUES = [3, 8, 12, 17, 23, 31, 38, 42, 56];

type ScratchMarker = 'L' | 'M' | 'H' | null;

interface ScratchRow {
  id: number;
  low: string;
  high: string;
  mid: string;
  value: string;
  action: string;
}

interface ProblemMeta {
  id: ProblemId;
  shortLabel: string;
  title: string;
  subtitle: string;
  target: number;
  questions: string[];
  inspectedMap: Record<number, string>;
  foundIndex: number | null;
}

const SAMPLE_MATH_PROBLEMS = [
  {
    label: 'Quadratic Equation',
    prompt: 'Solve 2x² - 5x - 3 = 0 for x.',
  },
  {
    label: 'Calculus Derivative',
    prompt: 'Find dy/dx for y = x³ · sin(x).',
  },
  {
    label: 'Geometry Triangle',
    prompt:
      'A right triangle has legs of length 6 cm and 8 cm. Find the hypotenuse and the area.',
  },
  {
    label: 'Dice Probability',
    prompt:
      'What is the probability of rolling a sum of 7 with two fair six-sided dice?',
  },
];

const SAMPLE_CODING_QUESTIONS = [
  {
    label: 'Two Sum · Hash Map',
    prompt:
      'Given an integer array nums and an integer target, return indices of the two numbers such that they add up to target in O(n) time.',
  },
  {
    label: 'Valid Parentheses · Stack',
    prompt:
      'Given a string s containing only "(", ")", "{", "}", "[", "]", determine if the input string has valid balanced brackets.',
  },
  {
    label: 'Longest Unique Substring',
    prompt:
      'Given a string s, find the length of the longest substring without repeating characters using a sliding window.',
  },
  {
    label: 'Debug Buggy Code',
    prompt:
      'Find and fix the bug in this function that should return the maximum value in a list of negative or positive numbers:\ndef find_max(nums):\n    best = 0\n    for x in nums:\n        if x > best:\n            best = x\n    return best',
  },
];

const CODING_LANGUAGES = [
  'Auto',
  'Python',
  'JavaScript',
  'TypeScript',
  'Java',
  'C++',
  'SQL',
] as const;

const PROBLEM_CATALOG: Record<ProblemId, ProblemMeta> = {
  custom_math: {
    id: 'custom_math',
    shortLabel: 'Any Math Problem',
    title: 'Universal AI Math Tutor',
    subtitle: 'Algebra, Calculus, Geometry, Probability & Word Problems',
    target: 0,
    questions: [
      'Identify what is given and what you need to find.',
      'Choose a governing equation, formula, or theorem.',
      'Show your intermediate transformation step by step.',
      'State and verify your final answer.',
    ],
    inspectedMap: {},
    foundIndex: null,
  },
  custom_coding: {
    id: 'custom_coding',
    shortLabel: 'Any Coding Question',
    title: 'Universal AI Coding Tutor',
    subtitle: 'DSA, Algorithms, Debugging, SQL & Complexity Analysis',
    target: 0,
    questions: [
      'Identify inputs, outputs, constraints, and edge cases.',
      'Choose a data structure or algorithmic approach.',
      'Write or trace your code / pseudocode step by step.',
      'State time & space complexity and verify an example.',
    ],
    inspectedMap: {},
    foundIndex: null,
  },
  target_31: {
    id: 'target_31',
    shortLabel: 'Target 31',
    title: 'Problem 1: Find Target 31',
    subtitle: 'Standard convergence trace',
    target: 31,
    questions: [
      'Initial values of low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final index where the target is found.',
      'Number of middle elements inspected.',
    ],
    inspectedMap: { 4: 'Mid 1', 6: 'Mid 2', 5: 'Mid 3' },
    foundIndex: 5,
  },
  target_8: {
    id: 'target_8',
    shortLabel: 'Target 8',
    title: 'Problem 2: Find Target 8',
    subtitle: 'Left-half high = mid - 1',
    target: 8,
    questions: [
      'Initial values of low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final index where the target is found.',
      'Number of middle elements inspected.',
    ],
    inspectedMap: { 4: 'Mid 1', 1: 'Mid 2' },
    foundIndex: 1,
  },
  target_25: {
    id: 'target_25',
    shortLabel: 'Target 25',
    title: 'Problem 3: Absent Target 25',
    subtitle: 'Stop when low > high',
    target: 25,
    questions: [
      'Initial values of low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final termination condition showing the target is not present.',
      'Number of middle elements inspected.',
    ],
    inspectedMap: { 4: 'Mid 1', 6: 'Mid 2', 5: 'Mid 3' },
    foundIndex: null,
  },
};

interface LearningPanelProps {
  problemId: ProblemId;
  customProblemText: string;
  activeCustomProblemInRun: string | null;
  onCustomProblemTextChange: (text: string) => void;
  onApplyCustomProblem: (problemText: string) => void;
  onSelectProblem: (problemId: ProblemId) => void;
  showTraceHighlights: boolean;
  onSendScratchpadToAnswer: (formattedText: string) => void;
  isBusy: boolean;
}

const MATH_REASONING_STEPS = [
  <>
    <strong className="text-white">Understand the Given:</strong> List known
    numbers, variables, units, constraints, and what you need to solve for.
  </>,
  <>
    <strong className="text-white">Pick a Strategy or Formula:</strong> Select
    the matching rule (factoring, quadratic formula, product rule, Pythagorean
    theorem, or sample space counting).
  </>,
  <>
    <strong className="text-white">Work Step by Step:</strong> Transform one
    expression at a time while checking signs, fractions, and exponents.
  </>,
  <>
    <strong className="text-white">Verify Your Result:</strong> Substitute your
    answer back into the original equation or check domain restrictions.
  </>,
];

const MATH_HINTS_RULES = [
  'LearnMate gives up to 3 progressive hints (Setup → Intermediate Step → Near-Completion).',
  'Even if you ask for the answer early, the full worked solution stays locked until all 3 hints are used.',
  'Solving the problem accurately at any step completes the run immediately.',
];

const CODING_REASONING_STEPS = [
  <>
    <strong className="text-white">Clarify Inputs &amp; Edge Cases:</strong>{' '}
    Identify input types, empty/single-element inputs, duplicates, and expected
    return values.
  </>,
  <>
    <strong className="text-white">Choose Data Structure &amp; Pattern:</strong>{' '}
    Pick a candidate pattern (hash map, two pointers, sliding window, stack,
    recursion/DP, BFS/DFS, or binary search).
  </>,
  <>
    <strong className="text-white">Write &amp; Trace Code:</strong> Implement or
    dry-run loop conditions, state transitions, and base cases on an example.
  </>,
  <>
    <strong className="text-white">Analyze Complexity &amp; Test:</strong> State
    Big-O time &amp; space complexity and verify edge cases.
  </>,
];

const CODING_HINTS_RULES = [
  'LearnMate gives up to 3 progressive hints (Pattern & Constraints → Logic / Bug Nudge → Near-Completion Scaffold).',
  'Even if you ask for the code early, the full reference implementation stays locked until all 3 hints are used.',
  'Submitting a correct working solution or bug fix in any language completes the run immediately.',
];

const ALGORITHM_STEPS = [
  <>
    Set <code className="text-pink-400 font-medium">low</code> to the first
    index.
  </>,
  <>
    Set <code className="text-pink-400 font-medium">high</code> to the last
    index.
  </>,
  <>
    Calculate{' '}
    <code className="text-pink-400 font-medium">
      mid = floor((low + high) / 2)
    </code>
    .
  </>,
  <>Compare the middle element with the target.</>,
  <>
    If the middle element is smaller than the target, update{' '}
    <code className="text-pink-400 font-medium">low = mid + 1</code>.
  </>,
  <>
    If the middle element is greater than the target, update{' '}
    <code className="text-pink-400 font-medium">high = mid - 1</code>.
  </>,
  <>
    Repeat while{' '}
    <code className="text-pink-400 font-medium">low &lt;= high</code>.
  </>,
  <>
    If <code className="text-pink-400 font-medium">low &gt; high</code>, the
    target is not present.
  </>,
];

const IMPORTANT_CONCEPTS = [
  'The input must be sorted.',
  'Array indexing starts at zero.',
  'Each iteration eliminates approximately half the remaining search range.',
  'Time complexity: O(log n).',
  'Auxiliary space: O(1) for the iterative approach.',
];

function nextMarker(current: ScratchMarker): ScratchMarker {
  if (current === null) return 'L';
  if (current === 'L') return 'M';
  if (current === 'M') return 'H';
  return null;
}

export function LearningPanel({
  problemId,
  customProblemText,
  activeCustomProblemInRun,
  onCustomProblemTextChange,
  onApplyCustomProblem,
  onSelectProblem,
  showTraceHighlights,
  onSendScratchpadToAnswer,
  isBusy,
}: LearningPanelProps) {
  const [scratchMarkers, setScratchMarkers] = useState<
    Record<number, ScratchMarker>
  >({});
  const [scratchRows, setScratchRows] = useState<ScratchRow[]>([
    { id: 1, low: '', high: '', mid: '', value: '', action: '' },
  ]);
  const [finalOutcomeNote, setFinalOutcomeNote] = useState('');
  const [inspectionCountNote, setInspectionCountNote] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [preferredLanguage, setPreferredLanguage] =
    useState<(typeof CODING_LANGUAGES)[number]>('Auto');

  const problem = PROBLEM_CATALOG[problemId] ?? PROBLEM_CATALOG.custom_math;
  const isCustomMath = problem.id === 'custom_math';
  const isCustomCoding = problem.id === 'custom_coding';
  const isCustomMode = isCustomMath || isCustomCoding;
  const hasMarkers = Object.values(scratchMarkers).some(Boolean);

  const handleTileClick = (index: number) => {
    if (showTraceHighlights) return;
    setScratchMarkers((prev) => ({
      ...prev,
      [index]: nextMarker(prev[index] ?? null),
    }));
  };

  const clearMarkers = () => {
    setScratchMarkers({});
  };

  const addScratchRow = () => {
    if (scratchRows.length >= 5) return;
    setScratchRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        low: '',
        high: '',
        mid: '',
        value: '',
        action: '',
      },
    ]);
  };

  const removeScratchRow = (id: number) => {
    setScratchRows((prev) =>
      prev.length > 1 ? prev.filter((r) => r.id !== id) : prev
    );
  };

  const updateScratchRow = (
    id: number,
    field: keyof Omit<ScratchRow, 'id'>,
    val: string
  ) => {
    setScratchRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: val } : row))
    );
  };

  const handleClearScratchpad = () => {
    setScratchRows([
      { id: 1, low: '', high: '', mid: '', value: '', action: '' },
    ]);
    setFinalOutcomeNote('');
    setInspectionCountNote('');
  };

  const handleCopyToAnswer = () => {
    const firstRow = scratchRows[0];
    const lines = [
      `Initial bounds: low = ${firstRow?.low || '?'}, high = ${firstRow?.high || '?'}`,
      ...scratchRows.map(
        (r, idx) =>
          `Iteration ${idx + 1}: low=${r.low || '?'}, high=${r.high || '?'}, mid=${r.mid || '?'}, Array[mid]=${r.value || '?'} -> ${r.action || 'compare and update'}`
      ),
      `Final outcome: ${finalOutcomeNote.trim() || '?'}`,
      `Middle elements inspected: ${inspectionCountNote.trim() || '?'}`,
    ];
    onSendScratchpadToAnswer(lines.join('\n'));
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Practice Problem Studio */}
      <section
        aria-label="Practice Problem Workspace"
        className="aura-card rounded-2xl p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-medium text-pink-400 mb-1">
              Practice Problem Workspace
            </p>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {problem.title}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">{problem.subtitle}</p>
          </div>

          {isCustomCoding ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-white bg-[#1A1624] border border-pink-400/45 rounded-xl px-3.5 py-2 shrink-0">
              <Code2 className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
              <span className="text-xs text-pink-300 font-mono">
                Coding Hints Mode
              </span>
            </div>
          ) : isCustomMath ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-white bg-[#1A1624] border border-pink-400/45 rounded-xl px-3.5 py-2 shrink-0">
              <Calculator className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
              <span className="text-xs text-pink-300 font-mono">
                Hints-Only Mode
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm font-semibold text-white bg-[#1A1624] border border-pink-400/45 rounded-xl px-3.5 py-2 shrink-0">
              <Target className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
              <span className="text-slate-300 text-xs">Target:</span>
              <span className="font-mono text-pink-400 tabular-nums font-bold text-base">
                {problem.target}
              </span>
            </div>
          )}
        </div>

        {/* 5 Mission Tabs: Any Math + Any Coding + 3 Binary Search Presets */}
        <div
          className="space-y-2.5 mb-6"
          role="tablist"
          aria-label="Choose Mathematics, Coding, or Binary Search Mode"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['custom_math', 'custom_coding'] as const).map((id) => {
              const item = PROBLEM_CATALOG[id];
              const active = item.id === problem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={isBusy}
                  onClick={() => onSelectProblem(item.id)}
                  className={`aura-card-interactive rounded-2xl p-3.5 text-left flex flex-col justify-between min-h-[82px] cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-pink-400/75 bg-[#1D1528]'
                      : 'border-white/12 bg-[#13131B]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white">
                      {id === 'custom_coding' ? (
                        <Code2 className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <Calculator className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
                      )}
                      <span>{item.shortLabel}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span
                      className={`text-[11px] font-mono ${
                        active ? 'text-pink-400' : 'text-slate-500'
                      }`}
                    >
                      {active ? 'Active' : 'Switch'}
                    </span>
                    <ArrowUpRight
                      className={`w-3.5 h-3.5 ${
                        active ? 'text-pink-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {(['target_31', 'target_8', 'target_25'] as const).map((id) => {
              const item = PROBLEM_CATALOG[id];
              const active = item.id === problem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={isBusy}
                  onClick={() => onSelectProblem(item.id)}
                  className={`aura-card-interactive rounded-2xl p-3 text-left flex flex-col justify-between min-h-[78px] cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-pink-400/75 bg-[#1D1528]'
                      : 'border-white/12 bg-[#13131B]'
                  }`}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-white">
                      {item.shortLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span
                      className={`text-[11px] font-mono ${
                        active ? 'text-pink-400' : 'text-slate-500'
                      }`}
                    >
                      {active ? 'Active' : 'Switch'}
                    </span>
                    <ArrowUpRight
                      className={`w-3.5 h-3.5 ${
                        active ? 'text-pink-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {isCustomMode ? (
          /* Universal Math or Coding Problem Statement Studio */
          <div className="space-y-5 mb-6">
            <div className="bg-[#0B0B11] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="custom-problem-input"
                    className="text-sm font-semibold text-white block"
                  >
                    {isCustomCoding
                      ? 'Enter Any Coding Question'
                      : 'Enter Any Math Problem'}
                  </label>
                  <p className="text-xs text-pink-400 mt-0.5">
                    {isCustomCoding
                      ? 'DSA, Algorithms, LeetCode-style, Debugging, SQL, or Complexity Analysis'
                      : 'Algebra, Calculus, Geometry, Trigonometry, Probability, or Word Problems'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-300 bg-amber-950/40 border border-amber-400/35 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>3 hints required before solution</span>
                </span>
              </div>

              {isCustomCoding && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400 mr-1">
                    Language:
                  </span>
                  {CODING_LANGUAGES.map((lang) => {
                    const selected = preferredLanguage === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setPreferredLanguage(lang)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors cursor-pointer disabled:opacity-50 ${
                          selected
                            ? 'bg-pink-500/20 border-pink-400 text-pink-200 font-semibold'
                            : 'bg-[#13131B] border-white/12 text-slate-400 hover:text-white'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              )}

              <textarea
                id="custom-problem-input"
                rows={isCustomCoding ? 4 : 3}
                disabled={isBusy}
                value={customProblemText}
                onChange={(e) => onCustomProblemTextChange(e.target.value)}
                placeholder={
                  isCustomCoding
                    ? 'Example: Given an array of integers nums and target, return indices of two numbers that add up to target. Or paste buggy code to debug...'
                    : 'Example: Solve 2x² - 5x - 3 = 0, or find the derivative of f(x) = x³·sin(x)...'
                }
                className={`w-full rounded-xl border border-white/15 bg-[#13131B] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400 resize-y ${
                  isCustomCoding ? 'font-mono text-xs sm:text-sm' : ''
                }`}
              />

              {activeCustomProblemInRun && (
                <div className="rounded-xl bg-[#181424] border border-pink-400/35 px-3.5 py-2.5 text-xs text-slate-200 whitespace-pre-wrap break-words">
                  <span className="font-semibold text-pink-400">
                    Active Session Problem:{' '}
                  </span>
                  <span>{activeCustomProblemInRun}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  {isCustomCoding
                    ? 'Tip: You can also paste any coding question or buggy snippet directly into the AI Coach chat.'
                    : 'Tip: You can also paste any math problem directly into the AI Coach chat.'}
                </span>
                <button
                  type="button"
                  disabled={isBusy || customProblemText.trim().length === 0}
                  onClick={() => {
                    const trimmed = customProblemText.trim();
                    const withLang =
                      isCustomCoding &&
                      preferredLanguage !== 'Auto' &&
                      !trimmed.toLowerCase().includes(preferredLanguage.toLowerCase())
                        ? `${trimmed}\n\nPreferred Language: ${preferredLanguage}`
                        : trimmed;
                    onApplyCustomProblem(withLang);
                  }}
                  className="aura-gradient-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full disabled:opacity-45 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Set Problem &amp; New Run</span>
                </button>
              </div>
            </div>

            {/* Quick Sample Problem Chips */}
            <div>
              <div className="text-xs font-semibold text-pink-400 mb-2">
                {isCustomCoding
                  ? 'Or launch a sample coding question:'
                  : 'Or launch a sample problem across math topics:'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(isCustomCoding
                  ? SAMPLE_CODING_QUESTIONS
                  : SAMPLE_MATH_PROBLEMS
                ).map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      const withLang =
                        isCustomCoding &&
                        preferredLanguage !== 'Auto' &&
                        !sample.prompt
                          .toLowerCase()
                          .includes(preferredLanguage.toLowerCase())
                          ? `${sample.prompt}\n\nPreferred Language: ${preferredLanguage}`
                          : sample.prompt;
                      onCustomProblemTextChange(sample.prompt);
                      onApplyCustomProblem(withLang);
                    }}
                    className="rounded-xl bg-[#13131B] border border-white/12 hover:border-pink-400/60 px-3.5 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-xs font-semibold text-pink-300">
                      {sample.label}
                    </div>
                    <div className="text-xs text-slate-200 mt-0.5 line-clamp-1">
                      {sample.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Binary Search Array & Scratchpad */
          <>
            <div className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                <span className="font-medium text-pink-400">
                  {showTraceHighlights
                    ? 'Verified Binary Search Trace (0-indexed)'
                    : 'Sorted Array · Click any box to mark L, M, or H'}
                </span>
                <div className="flex items-center gap-3">
                  {hasMarkers && !showTraceHighlights && (
                    <button
                      type="button"
                      onClick={clearMarkers}
                      className="inline-flex items-center gap-1 text-xs font-medium text-fuchsia-300 hover:text-pink-300 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear Markers</span>
                    </button>
                  )}
                  <span className="font-mono text-slate-400 tabular-nums">
                    9 elements (0–8)
                  </span>
                </div>
              </div>

              <div
                className="grid grid-cols-9 gap-1.5 sm:gap-2.5"
                role="table"
                aria-label="Sorted integer array with indices 0 to 8"
              >
                {ARRAY_VALUES.map((val, index) => {
                  const annotation = showTraceHighlights
                    ? problem.inspectedMap[index] ?? null
                    : null;
                  const isTargetMatch =
                    showTraceHighlights && problem.foundIndex === index;
                  const isInspected = showTraceHighlights && annotation !== null;
                  const marker = !showTraceHighlights
                    ? scratchMarkers[index] ?? null
                    : null;

                  const tileClass = isTargetMatch
                    ? 'aura-tile-target'
                    : isInspected || marker !== null
                      ? 'aura-tile-marked'
                      : 'aura-tile text-slate-100';

                  return (
                    <div
                      key={index}
                      className="flex flex-col items-center"
                      role="cell"
                    >
                      <span className="text-[11px] font-mono text-pink-400 tabular-nums mb-1.5">
                        {index}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTileClick(index)}
                        disabled={showTraceHighlights}
                        aria-label={`Index ${index}, value ${val}${marker ? `, marked ${marker}` : ''}`}
                        className={`w-full py-3 sm:py-3.5 rounded-xl text-center font-mono text-sm sm:text-base font-semibold tabular-nums ${tileClass} ${
                          showTraceHighlights ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        {val}
                      </button>
                      <span
                        className={`text-[11px] font-mono mt-1.5 h-4 ${
                          isTargetMatch
                            ? 'text-pink-400 font-semibold'
                            : isInspected || marker
                              ? 'text-fuchsia-300 font-semibold'
                              : 'text-transparent select-none'
                        }`}
                      >
                        {annotation ?? marker ?? '·'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {!showTraceHighlights && (
              <div className="bg-[#0B0B11] border border-white/10 rounded-2xl p-4 sm:p-5 mb-6 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Trace Scratchpad (Optional Draft)
                    </h3>
                    <p className="text-xs text-pink-400 mt-0.5">
                      Draft each step below and copy it into your answer box
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearScratchpad}
                      className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={addScratchRow}
                      disabled={scratchRows.length >= 5}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1A1724] border border-white/15 rounded-lg hover:border-pink-400/60 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-pink-400" aria-hidden="true" />
                      <span>Add Step</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2 overflow-x-auto">
                  <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-pink-400 px-1 min-w-[500px]">
                    <span className="col-span-1">Step</span>
                    <span className="col-span-2">Low</span>
                    <span className="col-span-2">High</span>
                    <span className="col-span-2">Mid</span>
                    <span className="col-span-2">Arr[Mid]</span>
                    <span className="col-span-3">Decision / Update</span>
                  </div>

                  {scratchRows.map((row, idx) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-12 gap-2 items-center min-w-[500px]"
                    >
                      <span className="col-span-1 text-xs font-mono text-slate-400 pl-1">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Iteration ${idx + 1} low`}
                        placeholder="0"
                        value={row.low}
                        onChange={(e) =>
                          updateScratchRow(row.id, 'low', e.target.value)
                        }
                        className="col-span-2 rounded-lg border border-white/15 bg-[#13131B] px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Iteration ${idx + 1} high`}
                        placeholder="8"
                        value={row.high}
                        onChange={(e) =>
                          updateScratchRow(row.id, 'high', e.target.value)
                        }
                        className="col-span-2 rounded-lg border border-white/15 bg-[#13131B] px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Iteration ${idx + 1} mid`}
                        placeholder="mid"
                        value={row.mid}
                        onChange={(e) =>
                          updateScratchRow(row.id, 'mid', e.target.value)
                        }
                        className="col-span-2 rounded-lg border border-white/15 bg-[#13131B] px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Iteration ${idx + 1} Array[mid]`}
                        placeholder="val"
                        value={row.value}
                        onChange={(e) =>
                          updateScratchRow(row.id, 'value', e.target.value)
                        }
                        className="col-span-2 rounded-lg border border-white/15 bg-[#13131B] px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                      />
                      <div className="col-span-3 flex items-center gap-1.5">
                        <input
                          type="text"
                          aria-label={`Iteration ${idx + 1} decision`}
                          placeholder="e.g. set low=..."
                          value={row.action}
                          onChange={(e) =>
                            updateScratchRow(row.id, 'action', e.target.value)
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#13131B] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                        />
                        {scratchRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeScratchRow(row.id)}
                            aria-label={`Remove step ${idx + 1}`}
                            className="text-slate-500 hover:text-pink-400 p-1 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <input
                    type="text"
                    aria-label="Draft final index or termination outcome"
                    placeholder="Final index (or why target is absent)"
                    value={finalOutcomeNote}
                    onChange={(e) => setFinalOutcomeNote(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#13131B] px-3 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                  />
                  <input
                    type="text"
                    aria-label="Draft middle elements inspected count"
                    placeholder="Number of middle elements inspected"
                    value={inspectionCountNote}
                    onChange={(e) => setInspectionCountNote(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#13131B] px-3 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-pink-400"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleCopyToAnswer}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D1628] border border-pink-400/45 rounded-xl hover:border-pink-400 transition-colors cursor-pointer"
                  >
                    {copiedNotice ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied to Answer Box!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5 text-pink-400" aria-hidden="true" />
                        <span>Copy Scratchpad to Answer Box</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Required Reasoning Checklist */}
        <div>
          <h3 className="text-xs font-semibold text-pink-400 mb-2">
            {isCustomMode
              ? 'Include your reasoning across these 4 steps:'
              : 'Explain all 5 points in your response:'}
          </h3>
          <ol className="space-y-1.5 text-sm text-slate-300 list-decimal list-inside">
            {problem.questions.map((q, idx) => (
              <li key={idx} className="leading-relaxed pl-1">
                {q}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Permanent Study Guide (Adapts between Universal Math, Universal Coding & Binary Search) */}
      <section
        aria-label="Binary Search Study Guide"
        className="aura-card rounded-2xl p-6 sm:p-7"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-pink-400 mb-1.5">
          <BookOpen className="w-4 h-4 text-fuchsia-400 shrink-0" aria-hidden="true" />
          <span>Study Guide · Always Available</span>
        </div>

        {isCustomCoding ? (
          <>
            <h2 className="text-lg sm:text-xl font-bold text-white mb-3 text-balance">
              Topic: Universal Coding Problem Solving
            </h2>

            <p className="text-sm leading-relaxed text-slate-300 mb-5">
              LearnMate coaches you through Data Structures &amp; Algorithms,
              Debugging, SQL, and Complexity Analysis using structured hints—so
              you design and write the code yourself before unlocking the full
              reference implementation.
            </p>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              4-Step Coding Reasoning Framework:
            </h3>
            <ol className="space-y-2 text-sm text-slate-200 mb-6 list-decimal list-inside">
              {CODING_REASONING_STEPS.map((step, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {step}
                </li>
              ))}
            </ol>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              Hints-Before-Solution Rules:
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
              {CODING_HINTS_RULES.map((rule, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {rule}
                </li>
              ))}
            </ul>
          </>
        ) : isCustomMath ? (
          <>
            <h2 className="text-lg sm:text-xl font-bold text-white mb-3 text-balance">
              Topic: Universal Math Problem Solving
            </h2>

            <p className="text-sm leading-relaxed text-slate-300 mb-5">
              LearnMate coaches you through Algebra, Calculus, Geometry,
              Trigonometry, Probability, and Word Problems using structured hints—so
              you discover the solution yourself before seeing the full derivation.
            </p>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              4-Step Mathematical Reasoning Framework:
            </h3>
            <ol className="space-y-2 text-sm text-slate-200 mb-6 list-decimal list-inside">
              {MATH_REASONING_STEPS.map((step, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {step}
                </li>
              ))}
            </ol>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              Hints-Before-Solution Rules:
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
              {MATH_HINTS_RULES.map((rule, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {rule}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className="text-lg sm:text-xl font-bold text-white mb-3 text-balance">
              Topic: Binary Search
            </h2>

            <p className="text-sm leading-relaxed text-slate-300 mb-2">
              Binary Search is an efficient searching algorithm used to find an
              element in a sorted collection.
            </p>
            <p className="text-sm leading-relaxed text-slate-300 mb-5">
              It works by repeatedly dividing the search range into two halves.
            </p>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              For an ascending sorted array:
            </h3>
            <ol className="space-y-2 text-sm text-slate-200 mb-6 list-decimal list-inside">
              {ALGORITHM_STEPS.map((step, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {step}
                </li>
              ))}
            </ol>

            <h3 className="text-xs font-semibold text-pink-400 mb-2.5">
              Important concepts:
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
              {IMPORTANT_CONCEPTS.map((concept, idx) => (
                <li key={idx} className="leading-relaxed pl-1">
                  {concept}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

