import { useEffect, useRef, useState } from 'react';
import { FileText, Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import type { ProblemId, RunState } from '../types';

interface FluidGradientBannerProps {
  runState: RunState | null;
  problemId: ProblemId;
  isSubmitting: boolean;
  onInsertOutline: () => void;
  onAppendTranscript: (spokenText: string) => void;
  onFocusCoachInput: () => void;
}

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getProblemBadge(problemId: ProblemId): string {
  if (problemId === 'custom_coding') return 'Any Coding Question';
  if (problemId === 'custom_math') return 'Any Math Problem';
  if (problemId === 'target_8') return 'Target 8';
  if (problemId === 'target_25') return 'Target 25';
  return 'Target 31';
}

export function FluidGradientBanner({
  runState,
  problemId,
  isSubmitting,
  onInsertOutline,
  onAppendTranscript,
  onFocusCoachInput,
}: FluidGradientBannerProps) {
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const badgeLabel = getProblemBadge(problemId);
  const isCustomMath = problemId === 'custom_math';
  const isCustomCoding = problemId === 'custom_coding';
  const runCompleted = runState?.runCompleted ?? false;
  const messages = runState?.conversationHistory ?? [];
  const latestTutorMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'tutor');

  const handleToggleVoice = () => {
    if (runCompleted || isSubmitting) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote(
        'Voice dictation is not supported in this browser — type or insert the outline below.'
      );
      window.setTimeout(() => setVoiceNote(null), 3500);
      onFocusCoachInput();
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onAppendTranscript(transcript);
          setVoiceNote(`Added voice trace: "${transcript}"`);
          window.setTimeout(() => setVoiceNote(null), 3000);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNote('Could not capture audio — try typing your trace below.');
        window.setTimeout(() => setVoiceNote(null), 3000);
      };
      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setVoiceNote(
        isCustomCoding
          ? 'Listening... speak your coding question or approach.'
          : isCustomMath
            ? 'Listening... speak your math problem or step.'
            : 'Listening... speak your Binary Search trace.'
      );
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNote('Microphone unavailable — type your answer in the coach box.');
      window.setTimeout(() => setVoiceNote(null), 3000);
    }
  };

  const handleReadLatestHint = () => {
    if (
      latestTutorMsg &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(latestTutorMsg.content);
      window.speechSynthesis.speak(utterance);
      setVoiceNote('Reading latest AI Study Coach guidance aloud.');
      window.setTimeout(() => setVoiceNote(null), 2500);
      return;
    }
    onFocusCoachInput();
  };

  return (
    <section
      aria-label="Ask LearnMate Fluid Workspace Header"
      className="fluid-motion-card rounded-3xl p-6 sm:p-7 border border-white/20"
    >
      {/* Swirling Silk Gradient Ribbon SVG Overlay */}
      <svg
        viewBox="0 0 900 320"
        preserveAspectRatio="none"
        className="fluid-motion-ribbon pointer-events-none absolute inset-0 w-full h-full opacity-85"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="silkFoldA" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
            <stop offset="35%" stopColor="#ec4899" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#1e0b36" stopOpacity="0.92" />
            <stop offset="88%" stopColor="#22d3ee" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id="silkFoldB" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f0720" stopOpacity="0.88" />
            <stop offset="48%" stopColor="#7c3aed" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f472b6" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path
          d="M -40 240 C 180 190, 340 60, 560 110 C 740 150, 810 40, 940 -10 L 940 340 L -40 340 Z"
          fill="url(#silkFoldA)"
        />
        <path
          d="M 140 330 C 310 210, 440 180, 620 75 C 760 -5, 850 10, 930 -20 L 930 140 C 760 190, 560 250, 360 330 Z"
          fill="url(#silkFoldB)"
        />
      </svg>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold text-white">
            <span className="w-5 h-5 rounded-full bg-white text-fuchsia-700 flex items-center justify-center">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
            </span>
            <span>Ask LearnMate · {badgeLabel}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-white">
            {isSubmitting ? (
              <>
                Analyzing your{' '}
                <span className="text-white/75">
                  {isCustomCoding
                    ? 'coding approach.'
                    : isCustomMath
                      ? 'mathematical reasoning.'
                      : 'Binary Search reasoning.'}
                </span>
              </>
            ) : runCompleted ? (
              <>
                Session complete,{' '}
                <span className="text-white/75">
                  review your understanding summary.
                </span>
              </>
            ) : isCustomCoding ? (
              <>
                Solve any coding question with{' '}
                <span className="text-white/75">
                  3 progressive hints—no code spoilers early.
                </span>
              </>
            ) : isCustomMath ? (
              <>
                Solve any math problem with{' '}
                <span className="text-white/75">
                  3 progressive hints—no spoilers early.
                </span>
              </>
            ) : (
              <>
                Trace your midpoint steps and{' '}
                <span className="text-white/75">
                  master Binary Search without spoilers.
                </span>
              </>
            )}
          </h2>

          {voiceNote && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-white bg-black/30 border border-white/20 rounded-xl px-3 py-1.5 inline-block"
            >
              {voiceNote}
            </p>
          )}
        </div>

        {/* Bottom-style 3-Button Voice & Quick-Action Capsule Dock */}
        <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
          <button
            type="button"
            onClick={onInsertOutline}
            disabled={runCompleted || isSubmitting}
            title="Insert 5-Step Outline"
            aria-label="Insert 5-step trace outline into answer box"
            className="w-12 h-12 rounded-full bg-white/20 border border-white/30 text-white hover:bg-white/30 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <FileText className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleToggleVoice}
            disabled={runCompleted || isSubmitting}
            aria-label={
              isListening ? 'Stop voice trace' : 'Dictate Binary Search trace'
            }
            className={`px-7 py-3.5 rounded-full border text-white font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-lg ${
              isListening
                ? 'bg-rose-600 border-white/60'
                : 'bg-white/25 border-white/40 hover:bg-white/35'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-5 h-5" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" aria-hidden="true" />
                <span>Speak Trace</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReadLatestHint}
            title={
              latestTutorMsg
                ? 'Read latest AI Coach hint aloud'
                : 'Focus answer composer'
            }
            aria-label={
              latestTutorMsg
                ? 'Read latest AI Coach hint aloud'
                : 'Focus answer composer'
            }
            className="w-12 h-12 rounded-full bg-white/20 border border-white/30 text-white hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
