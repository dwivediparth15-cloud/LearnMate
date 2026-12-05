import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  MessageSquare,
  Sparkles,
  Target,
} from 'lucide-react';

interface HowToUseSectionProps {
  isOpen: boolean;
  onToggle: () => void;
}

const GUIDE_STEPS = [
  {
    number: '01',
    title: 'Choose Any Math or Coding Question',
    description:
      'Enter any Math problem or Coding question (DSA, Debugging, SQL)—or switch to a Binary Search mission.',
    Icon: BookOpen,
  },
  {
    number: '02',
    title: 'Share Your First Step',
    description:
      'Write what is given, choose a formula, or submit a step in the AI Study Coach.',
    Icon: Target,
  },
  {
    number: '03',
    title: 'Unlock Up to 3 Progressive Hints',
    description:
      'LearnMate only gives hints until all 3 hints are used—never spoiling the answer early.',
    Icon: MessageSquare,
  },
  {
    number: '04',
    title: 'Verify & Review Summary',
    description:
      'Solve independently or unlock the full worked solution once all hints are spent.',
    Icon: Sparkles,
  },
];

export function HowToUseSection({ isOpen, onToggle }: HowToUseSectionProps) {
  return (
    <section
      aria-label="How to Use LearnMate"
      className="aura-card rounded-2xl px-5 py-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="text-sm font-semibold text-white">
              How to Use LearnMate
            </h2>
            <span className="text-xs font-medium text-pink-400">
              Explore, trace, and learn without spoilers
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-fuchsia-300 hover:text-pink-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isOpen ? 'Hide Guide' : 'Show Guide'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GUIDE_STEPS.map((step) => {
            const StepIcon = step.Icon;
            return (
              <div key={step.number} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#1C1726] border border-pink-400/35 text-pink-400 flex items-center justify-center shrink-0 mt-0.5">
                  <StepIcon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-pink-400">
                    Step {step.number}
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-400 mt-0.5">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
