import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isValidProblemId,
  CONCEPT_CARD_TEXT,
  GENERAL_CODING_GUIDE_TEXT,
  GENERAL_MATH_GUIDE_TEXT,
  LEARNING_TOPIC,
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  PROBLEMS,
} from './server/curriculum.ts';
import {
  AiProviderUnavailableError,
  checkGeminiHealth,
  MalformedModelResponseError,
} from './server/geminiTutor.ts';
import {
  getRunState,
  processLearnerTurn,
  revealSolutionForRun,
  startNewRun,
  TutorRuleError,
} from './server/tutorEngine.ts';
import { RunStoreCapacityError } from './server/stateStore.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const MAX_CUSTOM_PROBLEM_LENGTH = 2400;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

function createRateLimiter(maxRequests: number) {
  const requestsByIp = new Map<string, { count: number; resetAt: number }>();
  let lastCleanup = Date.now();

  return (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const now = Date.now();
    if (now - lastCleanup >= RATE_LIMIT_WINDOW_MS) {
      for (const [ip, bucket] of requestsByIp) {
        if (bucket.resetAt <= now) requestsByIp.delete(ip);
      }
      lastCleanup = now;
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    let bucket = requestsByIp.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
      requestsByIp.set(ip, bucket);
    }
    if (bucket.count >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function validateRunInput(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const { problemId, customProblemText } = req.body ?? {};
  if (problemId !== undefined && !isValidProblemId(problemId)) {
    res.status(400).json({
      error: 'Select a valid problem type.',
      code: 'INVALID_PROBLEM_ID',
    });
    return;
  }
  if (
    customProblemText !== undefined &&
    customProblemText !== null &&
    (typeof customProblemText !== 'string' ||
      customProblemText.length > MAX_CUSTOM_PROBLEM_LENGTH)
  ) {
    res.status(400).json({
      error: `Custom problem text must be at most ${MAX_CUSTOM_PROBLEM_LENGTH} characters.`,
      code: 'INVALID_CUSTOM_PROBLEM',
    });
    return;
  }
  next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  // Health & curriculum status
  app.get('/api/health', async (_req, res) => {
    const gemini = await checkGeminiHealth();
    res.json({
      status: 'ok',
      aiReady: gemini.configured,
    });
  });

  app.get('/api/curriculum', (_req, res) => {
    res.json({
      topic: LEARNING_TOPIC,
      conceptCard: CONCEPT_CARD_TEXT,
      generalMathGuide: GENERAL_MATH_GUIDE_TEXT,
      generalCodingGuide: GENERAL_CODING_GUIDE_TEXT,
      practiceProblem: {
        array: PRACTICE_ARRAY,
        target: PRACTICE_TARGET,
      },
      problems: Object.values(PROBLEMS).map((p) => ({
        id: p.id,
        title: p.title,
        subtitle: p.subtitle,
        difficulty: p.difficulty,
        array: p.array,
        target: p.target,
        questions: p.questions,
      })),
    });
  });

  // Start or reset a tutoring run
  app.post(
    '/api/tutor/start',
    createRateLimiter(20),
    validateRunInput,
    (req, res) => {
      const previousRunId =
        typeof req.body?.previousRunId === 'string'
          ? req.body.previousRunId
          : undefined;
      try {
        const state = startNewRun(
          previousRunId,
          req.body?.problemId,
          req.body?.customProblemText
        );
        res.status(201).json(state);
      } catch (err) {
        if (err instanceof RunStoreCapacityError) {
          res
            .status(503)
            .json({ error: err.message, code: 'SERVICE_AT_CAPACITY' });
          return;
        }
        throw err;
      }
    }
  );

  app.post(
    '/api/tutor/reset',
    createRateLimiter(20),
    validateRunInput,
    (req, res) => {
      const previousRunId =
        typeof req.body?.runId === 'string' ? req.body.runId : undefined;
      try {
        const state = startNewRun(
          previousRunId,
          req.body?.problemId,
          req.body?.customProblemText
        );
        res.json(state);
      } catch (err) {
        if (err instanceof RunStoreCapacityError) {
          res
            .status(503)
            .json({ error: err.message, code: 'SERVICE_AT_CAPACITY' });
          return;
        }
        throw err;
      }
    }
  );

  app.get('/api/tutor/state/:runId', createRateLimiter(60), (req, res) => {
    try {
      const state = getRunState(req.params.runId);
      res.json(state);
    } catch (err) {
      if (err instanceof TutorRuleError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          state: err.state,
        });
        return;
      }
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  app.post('/api/tutor/message', createRateLimiter(10), async (req, res) => {
    const runId = typeof req.body?.runId === 'string' ? req.body.runId : '';
    if (!runId) {
      res.status(400).json({
        error: 'A valid runId is required.',
        code: 'MISSING_RUN_ID',
      });
      return;
    }

    try {
      const state = await processLearnerTurn(runId, req.body?.message);
      res.json(state);
    } catch (err) {
      if (err instanceof TutorRuleError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          state: err.state,
        });
        return;
      }
      if (err instanceof AiProviderUnavailableError) {
        res.status(503).json({ error: err.message, code: err.code });
        return;
      }
      if (err instanceof MalformedModelResponseError) {
        res.status(502).json({ error: err.message, code: err.code });
        return;
      }
      console.error('Unexpected error in /api/tutor/message:', err);
      res.status(500).json({
        error: 'An unexpected server error occurred while evaluating your response.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  app.post(
    '/api/tutor/reveal-solution',
    createRateLimiter(10),
    async (req, res) => {
      const runId = typeof req.body?.runId === 'string' ? req.body.runId : '';
      if (!runId) {
        res.status(400).json({
          error: 'A valid runId is required.',
          code: 'MISSING_RUN_ID',
        });
        return;
      }

      try {
        const state = await revealSolutionForRun(runId);
        res.json(state);
      } catch (err) {
        if (err instanceof TutorRuleError) {
          res.status(err.statusCode).json({
            error: err.message,
            code: err.code,
            state: err.state,
          });
          return;
        }
        if (err instanceof AiProviderUnavailableError) {
          res.status(503).json({ error: err.message, code: err.code });
          return;
        }
        if (err instanceof MalformedModelResponseError) {
          res.status(502).json({ error: err.message, code: err.code });
          return;
        }
        console.error('Unexpected error in /api/tutor/reveal-solution:', err);
        res.status(500).json({
          error: 'Failed to reveal the reference solution.',
          code: 'INTERNAL_ERROR',
        });
      }
    }
  );

  app.use((
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (
      err instanceof SyntaxError &&
      'status' in err &&
      err.status === 400
    ) {
      res.status(400).json({
        error: 'Request body must contain valid JSON.',
        code: 'INVALID_JSON',
      });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(500).json({
      error: 'An unexpected server error occurred.',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LearnMate server listening on http://0.0.0.0:${PORT}`);
  });
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start LearnMate server:', err);
    process.exit(1);
  });
}
