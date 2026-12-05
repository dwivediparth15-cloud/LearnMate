import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONCEPT_CARD_TEXT,
  GENERAL_CODING_GUIDE_TEXT,
  GENERAL_MATH_GUIDE_TEXT,
  LEARNING_TOPIC,
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  PROBLEMS,
} from './server/curriculum.ts';
import { checkGeminiHealth } from './server/geminiTutor.ts';
import {
  getRunState,
  processLearnerTurn,
  revealSolutionForRun,
  startNewRun,
  TutorRuleError,
} from './server/tutorEngine.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

export function createApp() {
  const app = express();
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
  app.post('/api/tutor/start', (req, res) => {
    const previousRunId =
      typeof req.body?.previousRunId === 'string'
        ? req.body.previousRunId
        : undefined;
    const state = startNewRun(
      previousRunId,
      req.body?.problemId,
      req.body?.customProblemText
    );
    res.status(201).json(state);
  });

  app.post('/api/tutor/reset', (req, res) => {
    const previousRunId =
      typeof req.body?.runId === 'string' ? req.body.runId : undefined;
    const state = startNewRun(
      previousRunId,
      req.body?.problemId,
      req.body?.customProblemText
    );
    res.json(state);
  });

  app.get('/api/tutor/state/:runId', (req, res) => {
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

  app.post('/api/tutor/message', async (req, res) => {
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
      console.error('Unexpected error in /api/tutor/message:', err);
      res.status(500).json({
        error: 'An unexpected server error occurred while evaluating your response.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  app.post('/api/tutor/reveal-solution', async (req, res) => {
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
      console.error('Unexpected error in /api/tutor/reveal-solution:', err);
      res.status(500).json({
        error: 'Failed to reveal the reference solution.',
        code: 'INTERNAL_ERROR',
      });
    }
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
