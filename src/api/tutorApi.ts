import type { HealthStatus, ProblemId, RunState } from '../types';

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly state?: RunState;

  constructor(
    message: string,
    statusCode: number,
    code = 'REQUEST_FAILED',
    state?: RunState
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.code = code;
    this.state = state;
  }
}

async function handleJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiRequestError(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`,
      res.status,
      typeof data?.code === 'string' ? data.code : 'REQUEST_FAILED',
      data?.state as RunState | undefined
    );
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch('/api/health');
  return handleJsonResponse<HealthStatus>(res);
}

export async function startTutorRun(
  previousRunId?: string,
  problemId: ProblemId = 'custom_math',
  customProblemText?: string | null
): Promise<RunState> {
  const res = await fetch('/api/tutor/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousRunId, problemId, customProblemText }),
  });
  return handleJsonResponse<RunState>(res);
}

export async function resetTutorRun(
  runId?: string,
  problemId: ProblemId = 'custom_math',
  customProblemText?: string | null
): Promise<RunState> {
  const res = await fetch('/api/tutor/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId, problemId, customProblemText }),
  });
  return handleJsonResponse<RunState>(res);
}

export async function sendLearnerMessage(
  runId: string,
  message: string
): Promise<RunState> {
  const res = await fetch('/api/tutor/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId, message }),
  });
  return handleJsonResponse<RunState>(res);
}

export async function revealSolution(runId: string): Promise<RunState> {
  const res = await fetch('/api/tutor/reveal-solution', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId }),
  });
  return handleJsonResponse<RunState>(res);
}
