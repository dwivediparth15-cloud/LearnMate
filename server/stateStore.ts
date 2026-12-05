import crypto from 'node:crypto';
import { getProblemDefinition, isCustomProblemMode } from './curriculum.ts';
import type { InternalRunState, ProblemId, RunState } from './types.ts';

const MAX_TURNS = 4;
const MAX_HINTS = 3;
const RUN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_ACTIVE_RUNS = 5000;

const runs = new Map<string, InternalRunState>();

export class RunStoreCapacityError extends Error {
  constructor() {
    super('The tutoring service is temporarily at capacity. Please try again later.');
    this.name = 'RunStoreCapacityError';
  }
}

function pruneStaleRuns(): void {
  const cutoff = Date.now() - RUN_TTL_MS;
  for (const [id, run] of runs.entries()) {
    if (run.updatedAt < cutoff && !run.processing) {
      runs.delete(id);
    }
  }
}

export function createRun(
  problemId: ProblemId = 'custom_math',
  customProblemText?: string | null
): InternalRunState {
  pruneStaleRuns();
  if (runs.size >= MAX_ACTIVE_RUNS) {
    throw new RunStoreCapacityError();
  }

  const now = Date.now();
  const runId = crypto.randomUUID();
  const normalizedProblem =
    isCustomProblemMode(problemId) &&
    typeof customProblemText === 'string' &&
    customProblemText.trim().length > 0
      ? customProblemText.trim().slice(0, 2400)
      : null;

  const run: InternalRunState = {
    runId,
    problemId,
    customProblemText: normalizedProblem,
    turnCount: 0,
    maxTurns: MAX_TURNS,
    hintCount: 0,
    maxHints: MAX_HINTS,
    clarificationUsed: false,
    conversationHistory: [],
    understandingLevel: null,
    summary: null,
    runCompleted: false,
    solutionRevealed: false,
    referenceSolution: null,
    customWorkedSolution: null,
    createdAt: now,
    updatedAt: now,
    processing: false,
    lastMisconception: null,
    understoodConceptsBuffer: [],
    pendingSolution: null,
  };
  runs.set(runId, run);
  return run;
}

export function getRun(runId: string): InternalRunState | undefined {
  return runs.get(runId);
}

export function resetAndCreateRun(
  previousRunId?: string,
  problemId: ProblemId = 'custom_math',
  customProblemText?: string | null
): InternalRunState {
  if (previousRunId) {
    const existing = runs.get(previousRunId);
    if (existing && !existing.processing) {
      runs.delete(previousRunId);
    }
  }
  return createRun(problemId, customProblemText);
}

export function toPublicRunState(run: InternalRunState): RunState {
  const problem = getProblemDefinition(run.problemId);
  const isCustom = isCustomProblemMode(run.problemId);
  return {
    runId: run.runId,
    problemId: run.problemId,
    customProblemText: run.customProblemText,
    turnCount: run.turnCount,
    maxTurns: run.maxTurns,
    hintCount: run.hintCount,
    maxHints: run.maxHints,
    clarificationUsed: run.clarificationUsed,
    conversationHistory: run.conversationHistory,
    understandingLevel: run.understandingLevel,
    summary: run.summary,
    runCompleted: run.runCompleted,
    solutionRevealed: run.solutionRevealed,
    referenceSolution:
      run.solutionRevealed && !isCustom
        ? problem.referenceSolution
        : null,
    customWorkedSolution:
      run.solutionRevealed && isCustom
        ? run.customWorkedSolution
        : null,
  };
}
