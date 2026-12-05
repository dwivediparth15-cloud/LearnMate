import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  ApiRequestError,
  fetchHealth,
  resetTutorRun,
  revealSolution,
  sendLearnerMessage,
  startTutorRun,
} from './api/tutorApi';
import { FluidGradientBanner } from './components/FluidGradientBanner';
import { Header, type AppPage } from './components/Header';
import { LearningOSPage } from './components/LearningOSPage';
import { LearningPanel } from './components/LearningPanel';
import { StudyHubPage } from './components/StudyHubPage';
import { ToolsAnalyticsPage } from './components/ToolsAnalyticsPage';
import { TutorPanel } from './components/TutorPanel';
import type { ProblemId, RunState } from './types';

const QUICK_OUTLINE_TEMPLATE = `1. Initial bounds: low = , high = 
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

type CustomModeId = 'custom_math' | 'custom_coding';

function isCustomMode(problemId: ProblemId): problemId is CustomModeId {
  return problemId === 'custom_math' || problemId === 'custom_coding';
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('hub');
  const [runState, setRunState] = useState<RunState | null>(null);
  const [activeProblemId, setActiveProblemId] =
    useState<ProblemId>('custom_math');
  const [customProblemTexts, setCustomProblemTexts] = useState<
    Record<CustomModeId, string>
  >({
    custom_math: '',
    custom_coding: '',
  });
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [draft, setDraft] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHowToUse, setShowHowToUse] = useState(true);
  const [focusSeconds, setFocusSeconds] = useState(15 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const lastFailedMessageRef = useRef<string | null>(null);

  const activeCustomProblemText = isCustomMode(activeProblemId)
    ? customProblemTexts[activeProblemId]
    : '';

  const setActiveCustomProblemText = useCallback(
    (text: string, modeOverride?: CustomModeId) => {
      const targetMode: CustomModeId =
        modeOverride ??
        (isCustomMode(activeProblemId) ? activeProblemId : 'custom_math');
      setCustomProblemTexts((prev) => ({
        ...prev,
        [targetMode]: text,
      }));
    },
    [activeProblemId]
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const initializeSession = useCallback(
    async (problemId: ProblemId = 'custom_math', customText?: string | null) => {
      setIsInitializing(true);
      setErrorMessage(null);
      try {
        const [health, initialState] = await Promise.all([
          fetchHealth().catch(() => ({ status: 'ok', aiReady: false })),
          startTutorRun(undefined, problemId, customText),
        ]);
        setAiReady(health.aiReady);
        setRunState(initialState);
        setActiveProblemId(initialState.problemId);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to initialize tutoring session.'
        );
      } finally {
        setIsInitializing(false);
      }
    },
    []
  );

  useEffect(() => {
    void initializeSession('custom_math');
  }, [initializeSession]);

  const submitMessageText = useCallback(
    async (textToSend: string) => {
      if (!runState || isSubmitting || runState.runCompleted) return;
      setIsSubmitting(true);
      setErrorMessage(null);

      try {
        const updated = await sendLearnerMessage(runState.runId, textToSend);
        setRunState(updated);
        if (updated.customProblemText && isCustomMode(updated.problemId)) {
          const mode = updated.problemId;
          setCustomProblemTexts((prev) =>
            prev[mode].trim().length === 0
              ? { ...prev, [mode]: updated.customProblemText ?? '' }
              : prev
          );
        }
        setDraft('');
        lastFailedMessageRef.current = null;
        setAiReady(true);
      } catch (err) {
        if (err instanceof ApiRequestError) {
          if (err.state) {
            setRunState(err.state);
          }
          if (err.code === 'AI_UNAVAILABLE') {
            setAiReady(false);
          }
          lastFailedMessageRef.current = textToSend;
          setErrorMessage(err.message);
        } else {
          lastFailedMessageRef.current = textToSend;
          setErrorMessage(
            'Could not reach the LearnMate backend. Please check your connection and try again.'
          );
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, runState]
  );

  const handleSubmit = useCallback(() => {
    void submitMessageText(draft);
  }, [draft, submitMessageText]);

  const handleRetryLast = useCallback(() => {
    if (lastFailedMessageRef.current !== null) {
      void submitMessageText(lastFailedMessageRef.current);
    }
  }, [submitMessageText]);

  const handleShowSolution = useCallback(async () => {
    if (!runState || isSubmitting || runState.runCompleted) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await revealSolution(runState.runId);
      setRunState(updated);
      lastFailedMessageRef.current = null;
    } catch (err) {
      if (err instanceof ApiRequestError && err.state) {
        setRunState(err.state);
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to reveal the reference solution.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, runState]);

  const startFreshRunForProblem = useCallback(
    async (problemId: ProblemId, customText?: string | null) => {
      setIsInitializing(true);
      setErrorMessage(null);
      lastFailedMessageRef.current = null;
      try {
        const resolvedCustomText = isCustomMode(problemId)
          ? (customText ?? customProblemTexts[problemId]).trim() || null
          : null;
        const freshState = await resetTutorRun(
          runState?.runId,
          problemId,
          resolvedCustomText
        );
        setRunState(freshState);
        setActiveProblemId(freshState.problemId);
        setDraft('');
        const health = await fetchHealth().catch(() => ({
          status: 'ok',
          aiReady: aiReady ?? false,
        }));
        setAiReady(health.aiReady);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not start a new run. Please try again.'
        );
      } finally {
        setIsInitializing(false);
      }
    },
    [aiReady, customProblemTexts, runState?.runId]
  );

  const handleStartNewRun = useCallback(() => {
    void startFreshRunForProblem(activeProblemId);
  }, [activeProblemId, startFreshRunForProblem]);

  const handleApplyCustomProblem = useCallback(
    (problemText: string) => {
      if (isSubmitting || isInitializing) return;
      const targetMode: CustomModeId = isCustomMode(activeProblemId)
        ? activeProblemId
        : 'custom_math';
      setActiveCustomProblemText(problemText, targetMode);
      void startFreshRunForProblem(targetMode, problemText);
    },
    [
      activeProblemId,
      isInitializing,
      isSubmitting,
      setActiveCustomProblemText,
      startFreshRunForProblem,
    ]
  );

  const handleSelectProblem = useCallback(
    (nextProblemId: ProblemId) => {
      if (
        nextProblemId === activeProblemId ||
        isSubmitting ||
        isInitializing
      ) {
        return;
      }
      void startFreshRunForProblem(nextProblemId);
    },
    [activeProblemId, isInitializing, isSubmitting, startFreshRunForProblem]
  );

  const handleSendScratchpadToAnswer = useCallback((formattedText: string) => {
    setDraft(formattedText);
  }, []);

  const openWorkspaceAndFocus = useCallback(() => {
    setActivePage('workspace');
    window.setTimeout(() => {
      const el = document.getElementById(
        'learner-response'
      ) as HTMLTextAreaElement | null;
      if (el) {
        el.focus();
      }
    }, 60);
  }, []);

  const handleSelectProblemAndOpenWorkspace = useCallback(
    (nextProblemId: ProblemId) => {
      setActivePage('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (
        nextProblemId !== activeProblemId &&
        !isSubmitting &&
        !isInitializing
      ) {
        void startFreshRunForProblem(nextProblemId);
      }
    },
    [activeProblemId, isInitializing, isSubmitting, startFreshRunForProblem]
  );

  const handleInsertOutlineAndOpenWorkspace = useCallback(() => {
    if (runState && !runState.runCompleted && !isSubmitting && !isInitializing) {
      const template =
        activeProblemId === 'custom_coding'
          ? CODING_OUTLINE_TEMPLATE
          : activeProblemId === 'custom_math'
            ? MATH_OUTLINE_TEMPLATE
            : QUICK_OUTLINE_TEMPLATE;
      setDraft((prev) =>
        prev.trim().length === 0 ? template : `${prev.trimEnd()}\n\n${template}`
      );
    }
    openWorkspaceAndFocus();
  }, [activeProblemId, isInitializing, isSubmitting, openWorkspaceAndFocus, runState]);

  const handleSelectPage = useCallback((page: AppPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen aura-canvas text-slate-100 flex flex-col">
      <Header
        activePage={activePage}
        onSelectPage={handleSelectPage}
        aiReady={aiReady}
        isSubmitting={isSubmitting}
        runCompleted={runState?.runCompleted ?? false}
        hasApiError={Boolean(errorMessage)}
        timerRunning={timerRunning}
        focusSeconds={focusSeconds}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activePage === 'hub' ? (
          <StudyHubPage
            runState={runState}
            activeProblemId={activeProblemId}
            hasDraft={draft.trim().length > 0}
            showHowToUse={showHowToUse}
            onToggleHowToUse={() => setShowHowToUse((prev) => !prev)}
            onSelectProblemAndOpenWorkspace={handleSelectProblemAndOpenWorkspace}
            onOpenTools={() => handleSelectPage('tools')}
            onOpenWorkspace={openWorkspaceAndFocus}
            onInsertOutlineAndOpenWorkspace={
              handleInsertOutlineAndOpenWorkspace
            }
            focusSeconds={focusSeconds}
            timerRunning={timerRunning}
            onToggleTimer={() => setTimerRunning((prev) => !prev)}
            onResetTimer={() => {
              setTimerRunning(false);
              setFocusSeconds(15 * 60);
            }}
          />
        ) : activePage === 'tools' ? (
          <ToolsAnalyticsPage
            runState={runState}
            activeProblemId={activeProblemId}
            onSelectProblem={handleSelectProblem}
            onGoToHub={() => handleSelectPage('hub')}
            onGoToCoach={openWorkspaceAndFocus}
            isBusy={isSubmitting || isInitializing}
          />
        ) : activePage === 'learningOs' ? (
          <LearningOSPage
            runState={runState}
            activeProblemId={activeProblemId}
            draft={draft}
            onDraftChange={setDraft}
            onSubmitMessage={(text) => {
              void submitMessageText(text);
            }}
            onStartNewRun={handleStartNewRun}
            onShowSolution={() => {
              void handleShowSolution();
            }}
            onSelectProblemAndOpenCoach={handleSelectProblemAndOpenWorkspace}
            onGoToHub={() => handleSelectPage('hub')}
            onGoToTools={() => handleSelectPage('tools')}
            onGoToCoach={openWorkspaceAndFocus}
            timerRunning={timerRunning}
            focusSeconds={focusSeconds}
            onToggleTimer={() => setTimerRunning((prev) => !prev)}
            isSubmitting={isSubmitting}
            isBusy={isSubmitting || isInitializing}
          />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectPage('hub')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Page 1 · Study Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPage('tools')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-200 hover:bg-orange-500/30 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Page 2 · Tools & Analytics</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPage('learningOs')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/30 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Page 4 · Learning OS</span>
                </button>
              </div>

              <span className="text-xs font-medium text-pink-300">
                Page 3 · Practice Problem, Study Guide & 3D AI Study Coach
              </span>
            </div>

            <FluidGradientBanner
              runState={runState}
              problemId={activeProblemId}
              isSubmitting={isSubmitting}
              onInsertOutline={handleInsertOutlineAndOpenWorkspace}
              onAppendTranscript={(spokenText) =>
                setDraft((prev) =>
                  prev.trim().length === 0
                    ? spokenText
                    : `${prev.trimEnd()} ${spokenText}`
                )
              }
              onFocusCoachInput={openWorkspaceAndFocus}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6">
                <LearningPanel
                  problemId={activeProblemId}
                  customProblemText={activeCustomProblemText}
                  activeCustomProblemInRun={runState?.customProblemText ?? null}
                  onCustomProblemTextChange={(text) =>
                    setActiveCustomProblemText(text)
                  }
                  onApplyCustomProblem={handleApplyCustomProblem}
                  onSelectProblem={handleSelectProblem}
                  showTraceHighlights={Boolean(runState?.runCompleted)}
                  onSendScratchpadToAnswer={handleSendScratchpadToAnswer}
                  isBusy={isSubmitting || isInitializing}
                />
              </div>

              <div className="lg:col-span-6">
                <TutorPanel
                  runState={runState}
                  draft={draft}
                  onDraftChange={setDraft}
                  onSubmit={handleSubmit}
                  onShowSolution={handleShowSolution}
                  onStartNewRun={handleStartNewRun}
                  isSubmitting={isSubmitting}
                  isInitializing={isInitializing}
                  errorMessage={errorMessage}
                  onDismissError={() => setErrorMessage(null)}
                  onRetryLast={handleRetryLast}
                  canRetry={lastFailedMessageRef.current !== null}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
