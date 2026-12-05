import {
  AlertCircle,
  BarChart2,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  Sparkles,
} from 'lucide-react';

export type AppPage = 'hub' | 'tools' | 'workspace' | 'learningOs';

interface HeaderProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  aiReady: boolean | null;
  isSubmitting: boolean;
  runCompleted: boolean;
  hasApiError: boolean;
  timerRunning: boolean;
  focusSeconds: number;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function Header({
  activePage,
  onSelectPage,
  aiReady,
  isSubmitting,
  runCompleted,
  hasApiError,
  timerRunning,
  focusSeconds,
}: HeaderProps) {
  let statusText = 'AI Tutor Ready';
  let StatusIcon = CheckCircle2;
  let statusColorClass = 'text-fuchsia-300';

  if (isSubmitting) {
    statusText = 'Thinking';
    StatusIcon = Loader2;
    statusColorClass = 'text-pink-400';
  } else if (hasApiError || aiReady === false) {
    statusText = 'AI Tutor Unavailable';
    StatusIcon = AlertCircle;
    statusColorClass = 'text-rose-400';
  } else if (runCompleted) {
    statusText = 'Session Complete';
    StatusIcon = CheckCircle2;
    statusColorClass = 'text-pink-400';
  } else if (aiReady === null) {
    statusText = 'Connecting';
    StatusIcon = Loader2;
    statusColorClass = 'text-slate-400';
  }

  return (
    <header className="border-b border-white/10 bg-[#090816]/90 sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full aura-gradient-bg text-white flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(217,70,239,0.4)]">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
              LearnMate
            </h1>
            <p className="text-xs font-medium text-pink-400 truncate">
              Your Personal AI Learning Companion
            </p>
          </div>
        </div>

        {/* 3-Page Navigation Switcher */}
        <nav
          aria-label="LearnMate Pages"
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#151428] border border-white/12"
        >
          <button
            type="button"
            onClick={() => onSelectPage('hub')}
            aria-current={activePage === 'hub' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activePage === 'hub'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page 1 · Study Hub</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectPage('tools')}
            aria-current={activePage === 'tools' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activePage === 'tools'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page 2 · Tools & Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectPage('workspace')}
            aria-current={activePage === 'workspace' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activePage === 'workspace'
                ? 'aura-gradient-bg text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page 3 · Practice & Coach</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectPage('learningOs')}
            aria-current={activePage === 'learningOs' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activePage === 'learningOs'
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page 4 · Learning OS</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {timerRunning && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-xs font-mono text-sky-300 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{formatTimer(focusSeconds)}</span>
            </div>
          )}

          <div
            className={`flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 ${statusColorClass}`}
            role="status"
            aria-live="polite"
          >
            <StatusIcon
              className={`w-4 h-4 shrink-0 ${
                isSubmitting || aiReady === null ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            <span>{statusText}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
