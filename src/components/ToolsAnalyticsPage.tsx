import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  BookOpen,
  Bot,
  Calendar,
  CreditCard,
  Layers,
  MessageSquare,
  Sliders,
  TrendingDown,
} from 'lucide-react';
import type { ProblemId, RunState } from '../types';

interface ToolsAnalyticsPageProps {
  runState: RunState | null;
  activeProblemId: ProblemId;
  onSelectProblem: (problemId: ProblemId) => void;
  onGoToHub: () => void;
  onGoToCoach: () => void;
  isBusy: boolean;
}

interface CurveNode {
  step: string;
  candidates: number;
  pctLabel: string;
  note: string;
  x: number;
  y: number;
}

const WORST_CASE_CURVE: CurveNode[] = [
  {
    step: 'Start',
    candidates: 9,
    pctLabel: '100% range',
    note: 'Full sorted array [0..8]',
    x: 24,
    y: 20,
  },
  {
    step: 'Step 1',
    candidates: 4,
    pctLabel: '-55.6%',
    note: '1st midpoint cuts >= half',
    x: 108,
    y: 56,
  },
  {
    step: 'Step 2',
    candidates: 2,
    pctLabel: '-77.8%',
    note: '2nd midpoint halves again',
    x: 192,
    y: 78,
  },
  {
    step: 'Step 3',
    candidates: 1,
    pctLabel: '-88.9%',
    note: 'Single element or halt',
    x: 276,
    y: 94,
  },
  {
    step: 'Step 4',
    candidates: 0,
    pctLabel: 'O(log n)',
    note: 'Worst-case max bound',
    x: 356,
    y: 106,
  },
];

function getProblemBadge(problemId: ProblemId): string {
  if (problemId === 'custom_coding') return 'Any Coding Question';
  if (problemId === 'custom_math') return 'Any Math Problem';
  if (problemId === 'target_8') return 'Target 8';
  if (problemId === 'target_25') return 'Target 25';
  return 'Target 31';
}

export function ToolsAnalyticsPage({
  runState,
  activeProblemId,
  onSelectProblem,
  onGoToHub,
  onGoToCoach,
  isBusy,
}: ToolsAnalyticsPageProps) {
  const [selectedStepIdx, setSelectedStepIdx] = useState(1);

  const selectedNode = WORST_CASE_CURVE[selectedStepIdx] ?? WORST_CASE_CURVE[1];
  const turnCount = runState?.turnCount ?? 0;
  const maxTurns = runState?.maxTurns ?? 4;
  const hintCount = runState?.hintCount ?? 0;
  const maxHints = runState?.maxHints ?? 3;
  const messages = runState?.conversationHistory ?? [];
  const badgeLabel = getProblemBadge(activeProblemId);
  const isCustomMath = activeProblemId === 'custom_math';
  const isCustomCoding = activeProblemId === 'custom_coding';

  const polylinePoints = WORST_CASE_CURVE.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `24,116 ${polylinePoints} 356,116`;

  return (
    <div className="space-y-6">
      {/* Top Page Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoToHub}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 hover:bg-orange-50 text-xs font-bold shadow-sm transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Page 1 · Study Hub</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-orange-300">
            Page 2 · Algorithm Tools & Search-Space Analytics
          </span>
          <button
            type="button"
            onClick={onGoToCoach}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
          >
            <span>Open Page 3 · Practice & Coach</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Nixtio-Style Two-Column Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Burnt-Orange Robotic Claw + Modern Tools Card */}
        <section
          aria-label="Modern Tools for Binary Search"
          className="lg:col-span-5 nixtio-orange-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[520px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/20 text-xs font-semibold text-orange-50">
              <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mission Card · {badgeLabel}</span>
            </span>

            <span className="text-xs font-mono text-orange-100/90 tabular-nums">
              Turn {turnCount}/{maxTurns}
            </span>
          </div>

          {/* Procedural SVG Robotic Grip Holding Sleek Obsidian Binary Search Card */}
          <div className="my-4 flex items-center justify-center">
            <svg
              viewBox="0 0 280 210"
              className="w-full max-w-[270px] h-auto drop-shadow-2xl"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="clawMetal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3f3f46" />
                  <stop offset="50%" stopColor="#18181b" />
                  <stop offset="100%" stopColor="#09090b" />
                </linearGradient>
                <linearGradient id="cardBody" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1f1b18" />
                  <stop offset="100%" stopColor="#0c0a09" />
                </linearGradient>
                <linearGradient id="goldChip" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fcd34d" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>

              {/* Top Robotic Arm Piston */}
              <rect x="128" y="0" width="24" height="32" rx="4" fill="#18181b" />
              <circle cx="140" cy="34" r="14" fill="url(#clawMetal)" stroke="#52525b" strokeWidth="2" />

              {/* Left & Right Articulated Claw Arms */}
              <path
                d="M 128 34 L 78 60 L 66 96 L 84 96 L 94 70 L 130 46 Z"
                fill="url(#clawMetal)"
                stroke="#3f3f46"
                strokeWidth="1.5"
              />
              <path
                d="M 152 34 L 202 60 L 214 96 L 196 96 L 186 70 L 150 46 Z"
                fill="url(#clawMetal)"
                stroke="#3f3f46"
                strokeWidth="1.5"
              />

              {/* Sleek Obsidian Algorithmic Card */}
              <rect
                x="44"
                y="74"
                width="192"
                height="118"
                rx="14"
                fill="url(#cardBody)"
                stroke="#44403c"
                strokeWidth="1.5"
              />
              {/* Orange Ribbon Accent on Card */}
              <path
                d="M 188 75 L 222 75 L 184 191 L 154 191 Z"
                fill="#c2410c"
                opacity="0.72"
              />
              {/* Gold Chip */}
              <rect x="64" y="106" width="28" height="22" rx="4" fill="url(#goldChip)" />
              <line x1="64" y1="117" x2="92" y2="117" stroke="#92400e" strokeWidth="1.2" />
              <line x1="78" y1="106" x2="78" y2="128" stroke="#92400e" strokeWidth="1.2" />

              {/* Card Text */}
              <text
                x="64"
                y="156"
                fill="#f5f5f4"
                fontSize="12"
                fontFamily="monospace"
                fontWeight="700"
              >
                O(log₂ n) · 0..8
              </text>
              <text
                x="64"
                y="174"
                fill="#fdba74"
                fontSize="10"
                fontFamily="sans-serif"
                fontWeight="600"
              >
                BINARY SEARCH PASS
              </text>

              {/* Bottom Claw Grip Clamp */}
              <rect x="128" y="182" width="24" height="18" rx="4" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-white">
                Modern Tools for Math, Coding &amp; Search
              </h2>
              <p className="text-sm text-orange-100/90 mt-2 leading-relaxed">
                {isCustomCoding
                  ? 'Solve any coding question using 3 progressive hints before unlocking the reference code & complexity analysis, or switch to Math or Binary Search.'
                  : isCustomMath
                    ? 'Solve any mathematical problem using 3 progressive hints before unlocking the full worked solution, or switch to Coding or Binary Search.'
                    : 'Visualize how each midpoint cut shrinks a sorted 9-element array in logarithmic time before testing yourself with the AI Coach.'}
              </p>
            </div>

            {/* Quick Mission Pill Selector */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'custom_math', label: 'Any Math' },
                  { id: 'custom_coding', label: 'Any Coding' },
                  { id: 'target_31', label: 'Target 31' },
                  { id: 'target_8', label: 'Target 8' },
                  { id: 'target_25', label: 'Absent 25' },
                ] as const
              ).map((m) => {
                const active = activeProblemId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onSelectProblem(m.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-black text-white'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* White Pill + Arrow Button matching Screenshot */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onGoToCoach}
                className="flex-1 py-3 px-5 rounded-full bg-white text-slate-900 hover:bg-orange-50 text-sm font-bold shadow-md transition-colors cursor-pointer"
              >
                Learn More & Practice
              </button>
              <button
                type="button"
                onClick={onGoToCoach}
                aria-label="Go to Page 3 Practice and AI Coach"
                className="w-11 h-11 rounded-full bg-white text-slate-900 hover:bg-orange-50 flex items-center justify-center shadow-md shrink-0 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Burnt-Orange Halving Curve + Crisp White Categories & Activity */}
        <section
          aria-label="Search-Space Curve and Session Activity"
          className="lg:col-span-7 nixtio-light-surface rounded-3xl overflow-hidden flex flex-col justify-between"
        >
          {/* Burnt-Orange Top Chart Zone */}
          <div className="nixtio-orange-card p-6 sm:p-7 rounded-b-3xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-orange-100/90">
                  Worst-Case Search Range Remaining (n = 9)
                </div>
                <div className="text-3xl sm:text-4xl font-bold text-white font-mono tabular-nums mt-0.5">
                  {selectedNode.candidates}{' '}
                  <span className="text-lg font-normal text-orange-100">
                    items
                  </span>
                </div>
              </div>

              <div className="w-10 h-10 rounded-full bg-white/20 border border-white/25 flex items-center justify-center text-white shrink-0">
                <Calendar className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>

            {/* Interactive SVG Curve + Black Floating Tooltip */}
            <div className="relative pt-10 pb-2">
              {/* Black Floating Tooltip matching $648.24 badge */}
              <div className="inline-flex flex-col rounded-2xl bg-[#141416] text-white px-3.5 py-2 shadow-xl mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold font-mono tabular-nums">
                    {selectedNode.candidates} items
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white text-slate-900 text-[10px] font-bold">
                    <TrendingDown className="w-3 h-3" aria-hidden="true" />
                    {selectedNode.pctLabel}
                  </span>
                </div>
                <span className="text-[11px] text-slate-300 mt-0.5">
                  {selectedNode.step} · {selectedNode.note}
                </span>
              </div>

              <svg
                viewBox="0 0 380 124"
                className="w-full h-32 overflow-visible"
                aria-label="Binary search range halving curve"
              >
                <defs>
                  <linearGradient id="nixtioArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                <polygon points={areaPoints} fill="url(#nixtioArea)" />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {WORST_CASE_CURVE.map((node, idx) => {
                  const isActive = idx === selectedStepIdx;
                  return (
                    <g
                      key={node.step}
                      onClick={() => setSelectedStepIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isActive ? 7 : 4.5}
                        fill={isActive ? '#ffffff' : 'rgba(255,255,255,0.7)'}
                        stroke="#9a2e06"
                        strokeWidth={isActive ? 2.5 : 1.5}
                      />
                      <text
                        x={node.x}
                        y={120}
                        textAnchor="middle"
                        fill={isActive ? '#ffffff' : 'rgba(255,255,255,0.75)'}
                        fontSize="10"
                        fontWeight={isActive ? '700' : '500'}
                      >
                        {node.step}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Crisp White Categories + Recent Session Activity */}
          <div className="p-6 sm:p-7 space-y-5 bg-white">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Algorithm Categories
                </h3>
                <button
                  type="button"
                  onClick={onGoToCoach}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                >
                  Practice in Page 3 →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="nixtio-tile rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Sorted Collection</span>
                    <Layers className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="text-xl font-bold text-slate-900 font-mono mt-2">
                    9 Elements
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mt-1">
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ascending order required</span>
                  </div>
                </div>

                <div className="nixtio-tile rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Zero-Indexed Bounds</span>
                    <Sliders className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="text-xl font-bold text-slate-900 font-mono mt-2">
                    0 .. 8
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-orange-600 mt-1">
                    <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>low = 0, high = n - 1</span>
                  </div>
                </div>

                <div className="nixtio-tile rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Midpoint Formula</span>
                    <BarChart2 className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="text-lg font-bold text-slate-900 font-mono mt-2">
                    floor((L+H)/2)
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mt-1">
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Halves search space</span>
                  </div>
                </div>

                <div className="nixtio-tile rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Iterative Space</span>
                    <BookOpen className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="text-xl font-bold text-slate-900 font-mono mt-2">
                    O(1) · O(log n)
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-orange-600 mt-1">
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Max 4 inspections</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Real Session Activity Log (matching Recent Transactions list) */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  Recent Session Activity
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Hints {hintCount}/{maxHints}
                </span>
              </div>

              {messages.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex items-center justify-between gap-3">
                  <span>
                    No turns submitted yet for {badgeLabel}. Start your reasoning on Page 3.
                  </span>
                  <button
                    type="button"
                    onClick={onGoToCoach}
                    className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Start Turn 1
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.slice(-3).map((msg) => (
                    <div
                      key={msg.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            msg.role === 'learner'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-slate-900 text-white'
                          }`}
                        >
                          {msg.role === 'learner' ? (
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {msg.role === 'learner'
                              ? `Your Attempt · Turn ${msg.turnNumber}`
                              : `AI Coach · ${msg.status ?? 'Feedback'}`}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {msg.content}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-700 shrink-0">
                        T{msg.turnNumber}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Nixtio-Style Capsule Bar */}
            <div className="pt-1 flex justify-center">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-slate-100 border border-slate-200 shadow-sm">
                <button
                  type="button"
                  onClick={onGoToHub}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                >
                  Page 1 · Hub
                </button>
                <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-900 text-white">
                  Page 2 · Analytics
                </span>
                <button
                  type="button"
                  onClick={onGoToCoach}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-orange-700 hover:bg-white cursor-pointer"
                >
                  Page 3 · Coach →
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
