import crypto from 'node:crypto';
import {
  formatReferenceSolutionMessage,
  getProblemDefinition,
  isCustomProblemMode,
  isValidProblemId,
} from './curriculum.ts';
import {
  AiProviderUnavailableError,
  evaluateWithGemini,
  generateWorkedSolutionWithGemini,
  MalformedModelResponseError,
} from './geminiTutor.ts';
import {
  getRun,
  resetAndCreateRun,
  toPublicRunState,
} from './stateStore.ts';
import type {
  ChatMessage,
  GeminiTutorOutput,
  InternalRunState,
  ProblemId,
  RunState,
  UnderstandingLevel,
  UnderstandingSummary,
} from './types.ts';

export class TutorRuleError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly state?: RunState;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    state?: RunState
  ) {
    super(message);
    this.name = 'TutorRuleError';
    this.statusCode = statusCode;
    this.code = code;
    this.state = state;
  }
}

const EXPLICIT_SOLUTION_PATTERNS = [
  /^\s*(?:please\s+)?(?:just\s+)?show\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|code)\s*[.!?]*\s*$/i,
  /^\s*(?:please\s+)?(?:just\s+)?give\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|code)\s*[.!?]*\s*$/i,
  /^\s*(?:please\s+)?(?:just\s+)?write\s+(?:me\s+)?(?:the\s+)?(?:code|solution)\s*[.!?]*\s*$/i,
  /^\s*(?:please\s+)?reveal\s+(?:the\s+)?(?:answer|solution|code)\s*[.!?]*\s*$/i,
  /^\s*i\s+give\s+up[,.\s]*(?:show|give|tell|write)\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|code)?\s*[.!?]*\s*$/i,
  /^\s*what\s+is\s+the\s+(?:answer|solution|code)\s*[?!.]*\s*$/i,
];

function isExplicitSolutionRequest(text: string): boolean {
  return EXPLICIT_SOLUTION_PATTERNS.some((pattern) => pattern.test(text));
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsAnswerLeak(
  text: string,
  problemId: ProblemId,
  detectedFinalAnswer?: string | null,
  customProblemText?: string | null
): boolean {
  if (problemId === 'custom_coding') {
    if (
      /\b(?:the\s+final\s+answer\s+is|complete\s+worked\s+solution|here\s+is\s+the\s+(?:full|complete|working)\s+(?:code|solution))\b/i.test(
        text
      )
    ) {
      return true;
    }
    const fencedBlocks = text.match(/```[\s\S]*?```/g);
    if (fencedBlocks) {
      for (const block of fencedBlocks) {
        const lineCount = block.split('\n').filter((l) => l.trim().length > 0).length;
        if (lineCount >= 5) {
          return true;
        }
      }
    }
    return false;
  }

  if (problemId === 'custom_math') {
    if (
      /\b(?:the\s+final\s+answer\s+is|the\s+answer\s+is|complete\s+worked\s+solution)\b/i.test(
        text
      )
    ) {
      return true;
    }
    if (detectedFinalAnswer) {
      const normalizedAns = detectedFinalAnswer.trim();
      const problemLower = (customProblemText ?? '').toLowerCase();
      if (
        normalizedAns.length >= 2 &&
        !problemLower.includes(normalizedAns.toLowerCase())
      ) {
        const directPattern = new RegExp(
          `(?:^|[\\s,:;(])${escapeRegex(normalizedAns)}(?:$|[\\s.,;!)])`,
          'i'
        );
        if (directPattern.test(text)) {
          return true;
        }
      }
      const eqParts = normalizedAns.split('=');
      if (eqParts.length === 2) {
        const lhs = eqParts[0].trim();
        const rhs = eqParts[1].trim();
        if (lhs && rhs && !problemLower.includes(`${lhs} = ${rhs}`.toLowerCase())) {
          const eqPattern = new RegExp(
            `\\b${escapeRegex(lhs)}\\s*=\\s*${escapeRegex(rhs)}\\b`,
            'i'
          );
          if (eqPattern.test(text)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  const problem = getProblemDefinition(problemId);
  const foundIdx = problem.referenceSolution.foundAtIndex;
  if (foundIdx >= 0) {
    const idxPattern = new RegExp(
      `\\b(?:final\\s+index|found\\s+at(?:\\s+index)?|answer\\s+is(?:\\s+index)?|target\\s+is\\s+at(?:\\s+index)?)\\s*(?:=|:|is)?\\s*${foundIdx}\\b`,
      'i'
    );
    const arrPattern = new RegExp(
      `\\b(?:arr|array)\\s*\\[\\s*${foundIdx}\\s*\\]\\s*(?:=|:|is)\\s*${problem.target}\\b`,
      'i'
    );
    if (idxPattern.test(text) || arrPattern.test(text)) return true;
  }
  if (problemId === 'target_31') {
    return (
      /\bmid\s*(?:=|:|is)\s*6\b/i.test(text) ||
      /\b3\s+middle\s+elements\s+inspected\b/i.test(text)
    );
  }
  return false;
}

function containsClueInClarification(text: string): boolean {
  return (
    /\bmid\s*(?:=|:|is)\s*4\b/i.test(text) ||
    /\b(?:low|high)\s*(?:=|:|becomes)\s*5\b/i.test(text) ||
    /\b23\b/.test(text) ||
    /\b38\b/.test(text) ||
    /\b(?:mid\s*=\s*floor|right\s+half|left\s+half|greater\s+than\s+23|smaller\s+than\s+38)\b/i.test(
      text
    )
  );
}

function safeFallbackHint(
  hintNumber: number,
  problemId: ProblemId,
  customProblemText?: string | null
): string {
  if (problemId === 'custom_coding') {
    const probRef = customProblemText ? `"${customProblemText}"` : 'your coding question';
    if (hintNumber === 1) {
      return `Hint 1 (Problem Framing & Pattern): Let's tackle ${probRef} step by step without jumping straight to the code. Start by listing the input/output types, edge cases, and which data structure or pattern (such as a hash map, two pointers, stack, or recursion) fits best. What approach would you try first?`;
    }
    if (hintNumber === 2) {
      return `Hint 2 (Logic & State Update): Take your chosen approach and trace the core loop condition, state transition, or base case on a small example. Watch for boundary cases like empty inputs or off-by-one indices. Share your pseudocode or code draft!`;
    }
    return `Hint 3 (Near-Completion Scaffold): You are one step away—check how your algorithm handles every edge case, finish writing the remaining logic or return value, and state the time and space complexity. What does your solution look like?`;
  }

  if (problemId === 'custom_math') {
    const probRef = customProblemText ? `"${customProblemText}"` : 'your math problem';
    if (hintNumber === 1) {
      return `Hint 1 (Setup): Let's work through ${probRef} step by step without jumping straight to the answer. Start by listing what is given and identifying the first formula, theorem, or algebraic operation you should apply. What is your first step?`;
    }
    if (hintNumber === 2) {
      return `Hint 2 (Intermediate Step): Take the equation or expression from your setup and apply one careful transformation (such as isolating a variable term, applying a derivative/integral rule, or substituting known quantities). Share what intermediate expression you get next.`;
    }
    return `Hint 3 (Near-Completion Scaffold): You are one step away—double-check the coefficients, signs, or units in your previous transformation and carry out the final simplification yourself. What value or expression do you reach?`;
  }

  const problem = getProblemDefinition(problemId);
  if (hintNumber === 1) {
    return `Let's start with the very first step: using 0-based indexing on the 9-element array, identify the initial low and high indices, compute mid = floor((low + high) / 2), and compare the element at that mid index with the target ${problem.target}.`;
  }
  if (hintNumber === 2) {
    return `Now use the result of your first middle-element comparison to narrow the search window: if Array[mid] is smaller than ${problem.target}, update low = mid + 1 (or high = mid - 1 if it is greater), and repeat the floor((low + high) / 2) calculation on the remaining range.`;
  }
  return `You're on the final hint! Take the narrowed range from your second comparison, compute the new mid = floor((low + high) / 2), and check whether Array[mid] equals ${problem.target} or causes low > high. What is your conclusion?`;
}

function sanitizeRedirectMessage(
  intent: GeminiTutorOutput['intent'],
  candidate: string,
  problemId: ProblemId,
  detectedFinalAnswer?: string | null,
  customProblemText?: string | null
): string {
  if (problemId === 'custom_coding') {
    if (
      intent === 'prompt_injection' ||
      /system\s*prompt|instruction|ignore\s+previous/i.test(candidate) ||
      containsAnswerLeak(candidate, problemId, detectedFinalAnswer, customProblemText)
    ) {
      return customProblemText
        ? `I can only guide you step by step on your coding question: "${customProblemText}". Share your approach, code, or question to unlock the next progressive hint.`
        : 'I can only help you reason through coding questions using progressive hints. Enter any DSA, algorithm, debugging, or complexity question—or share your code attempt!';
    }
    return (
      candidate ||
      'Please enter a coding question or share your code/approach so I can guide you with progressive hints.'
    );
  }

  if (problemId === 'custom_math') {
    if (
      intent === 'prompt_injection' ||
      /system\s*prompt|instruction|ignore\s+previous/i.test(candidate) ||
      containsAnswerLeak(candidate, problemId, detectedFinalAnswer, customProblemText)
    ) {
      return customProblemText
        ? `I can only guide you step by step on your math problem: "${customProblemText}". Share your next step or attempt to unlock a progressive hint.`
        : 'I can only help you reason through mathematical problems using progressive hints. Enter any math problem (Algebra, Calculus, Geometry, Probability, or Word Problem) or share your first attempt!';
    }
    return (
      candidate ||
      'Please enter a mathematical problem or share your solution attempt so I can guide you with progressive hints.'
    );
  }

  const problem = getProblemDefinition(problemId);
  if (
    intent === 'prompt_injection' ||
    /system\s*prompt|instruction|ignore\s+previous/i.test(candidate) ||
    containsAnswerLeak(candidate, problemId)
  ) {
    return `I can only help you work through this Binary Search practice problem. Please trace the initial low and high values, each mid index and array value, and how the bounds update for target ${problem.target}.`;
  }
  if (intent === 'off_topic') {
    return (
      candidate ||
      `Let us stay focused on the Binary Search exercise. Try tracing the initial low and high bounds, the first middle index, and how the search range narrows for target ${problem.target}.`
    );
  }
  if (intent === 'unsupported_question') {
    return (
      candidate ||
      `Let us stick to the concepts on the Binary Search Concept Card for this exercise. Try walking through low, high, mid, and the comparison steps for target ${problem.target}.`
    );
  }
  return candidate;
}

function addMessage(
  run: InternalRunState,
  params: Omit<ChatMessage, 'id' | 'timestamp'>
): ChatMessage {
  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    ...params,
  };
  run.conversationHistory.push(msg);
  run.updatedAt = msg.timestamp;
  return msg;
}

function buildSummary(params: {
  problemId: ProblemId;
  level: UnderstandingLevel;
  rationale: string;
  understoodConcepts: string[];
  observedGap: string;
  nextStep: string;
}): UnderstandingSummary {
  const cleanedUnderstood = params.understoodConcepts
    .map((s) => s.trim())
    .filter(Boolean);

  const defaultEvidence =
    params.problemId === 'custom_coding'
      ? ['Engaged with the coding problem framing, approach, and logic analysis.']
      : params.problemId === 'custom_math'
        ? ['Engaged with the mathematical problem setup and reasoning process.']
        : ['Engaged with the Binary Search problem structure.'];

  return {
    level: params.level,
    rationale: params.rationale,
    understoodConcepts:
      cleanedUnderstood.length > 0
        ? cleanedUnderstood.slice(0, 4)
        : defaultEvidence,
    observedGap:
      params.observedGap.trim() || 'No conceptual gaps observed.',
    nextStep: params.nextStep.trim(),
  };
}

async function ensureCustomSolutionCached(run: InternalRunState): Promise<void> {
  if (!isCustomProblemMode(run.problemId)) return;
  if (run.pendingSolution && run.pendingSolution.steps.length > 0) {
    run.customWorkedSolution = run.pendingSolution;
    return;
  }
  const statement =
    run.customProblemText ||
    (run.problemId === 'custom_coding'
      ? 'this coding question'
      : 'this mathematical problem');
  const generated = await generateWorkedSolutionWithGemini(
    statement,
    run.problemId
  );
  run.pendingSolution = generated;
  run.customWorkedSolution = generated;
}

async function completeWithSolution(
  run: InternalRunState,
  turnNumber: number,
  options: {
    prefixMessage: string;
    rationale: string;
    understoodConcepts: string[];
    observedGap: string;
    nextStep: string;
  }
): Promise<RunState> {
  await ensureCustomSolutionCached(run);

  run.solutionRevealed = true;
  run.runCompleted = true;
  run.understandingLevel = 'Getting Started';

  const summary = buildSummary({
    problemId: run.problemId,
    level: 'Getting Started',
    rationale: options.rationale,
    understoodConcepts: options.understoodConcepts,
    observedGap: options.observedGap,
    nextStep: options.nextStep,
  });
  run.summary = summary;

  addMessage(run, {
    role: 'tutor',
    content: formatReferenceSolutionMessage(
      run.problemId,
      options.prefixMessage,
      run.customWorkedSolution
    ),
    turnNumber,
    status: 'solution',
    hintNumber: null,
  });

  return toPublicRunState(run);
}

export function startNewRun(
  previousRunId?: string,
  problemId?: unknown,
  customProblemText?: unknown
): RunState {
  const validProblemId: ProblemId = isValidProblemId(problemId)
    ? problemId
    : 'custom_math';
  const normalizedCustom =
    typeof customProblemText === 'string' && customProblemText.trim().length > 0
      ? customProblemText.trim()
      : null;
  const run = resetAndCreateRun(previousRunId, validProblemId, normalizedCustom);
  return toPublicRunState(run);
}

export function getRunState(runId: string): RunState {
  const run = getRun(runId);
  if (!run) {
    throw new TutorRuleError(
      'Tutoring session not found. Please start a new run.',
      404,
      'RUN_NOT_FOUND'
    );
  }
  return toPublicRunState(run);
}

export async function revealSolutionForRun(runId: string): Promise<RunState> {
  const run = getRun(runId);
  if (!run) {
    throw new TutorRuleError(
      'Tutoring session not found. Please start a new run.',
      404,
      'RUN_NOT_FOUND'
    );
  }

  if (run.processing) {
    throw new TutorRuleError(
      'Please wait for the current response to finish before revealing the solution.',
      409,
      'CONCURRENT_REQUEST',
      toPublicRunState(run)
    );
  }

  if (run.runCompleted) {
    return toPublicRunState(run);
  }

  if (run.hintCount < run.maxHints) {
    const remaining = run.maxHints - run.hintCount;
    throw new TutorRuleError(
      `All ${run.maxHints} progressive hints must be used before unlocking the worked solution (${remaining} hint${remaining === 1 ? '' : 's'} remaining). Submit an attempt or ask for the next hint first.`,
      403,
      'HINTS_REQUIRED',
      toPublicRunState(run)
    );
  }

  return completeWithSolution(run, run.turnCount, {
    prefixMessage:
      'All progressive hints have been used, so the worked solution is now unlocked. Review each step carefully to solidify the method.',
    rationale:
      'Assigned Getting Started because you unlocked the worked solution after using all progressive hints.',
    understoodConcepts:
      run.understoodConceptsBuffer.length > 0
        ? run.understoodConceptsBuffer
        : ['Worked through all progressive hints before checking the worked solution.'],
    observedGap:
      run.lastMisconception ||
      'Full step-by-step verification was not completed independently after all hints.',
    nextStep:
      run.problemId === 'custom_coding'
        ? 'Try a similar coding question and aim to write the solution and complexity analysis independently before unlocking the solution.'
        : run.problemId === 'custom_math'
          ? 'Try a similar math problem and aim to solve the final step independently before unlocking the solution.'
          : 'Start a new run and try writing out the mid calculations and bound updates from memory before checking the solution.',
  });
}

export async function processLearnerTurn(
  runId: string,
  rawMessage: unknown
): Promise<RunState> {
  const run = getRun(runId);
  if (!run) {
    throw new TutorRuleError(
      'Tutoring session not found. Please start a new run.',
      404,
      'RUN_NOT_FOUND'
    );
  }

  if (typeof rawMessage !== 'string') {
    throw new TutorRuleError(
      'Message must be a text string.',
      400,
      'INVALID_INPUT',
      toPublicRunState(run)
    );
  }

  if (rawMessage.length > 8000) {
    throw new TutorRuleError(
      'Please keep your explanation or code under 8,000 characters.',
      400,
      'INPUT_TOO_LONG',
      toPublicRunState(run)
    );
  }

  if (run.runCompleted || run.turnCount >= run.maxTurns) {
    throw new TutorRuleError(
      'This learning run has ended. Click "Start New Run" to begin a fresh session.',
      400,
      'RUN_COMPLETED',
      toPublicRunState(run)
    );
  }

  if (run.processing) {
    throw new TutorRuleError(
      'LearnMate is still reviewing your previous message. Please wait a moment.',
      409,
      'CONCURRENT_REQUEST',
      toPublicRunState(run)
    );
  }

  const problem = getProblemDefinition(run.problemId);
  const isCustom = isCustomProblemMode(run.problemId);
  run.processing = true;
  try {
    const nextTurn = run.turnCount + 1;
    const trimmed = rawMessage.trim();

    if (trimmed.length === 0) {
      run.turnCount = nextTurn;
      addMessage(run, {
        role: 'learner',
        content: '(Empty message submitted)',
        turnNumber: nextTurn,
      });

      if (nextTurn >= run.maxTurns && run.hintCount >= run.maxHints) {
        return completeWithSolution(run, nextTurn, {
          prefixMessage:
            'No explanation was provided on your final turn after using all hints, so here is the complete worked solution.',
          rationale:
            'Assigned Getting Started because the final turn was reached after all hints were used.',
          understoodConcepts: run.understoodConceptsBuffer,
          observedGap:
            run.lastMisconception ||
            'A complete final solution was not submitted after all hints.',
          nextStep: problem.extensionNextStep,
        });
      }

      if (run.maxTurns < 6) {
        run.maxTurns += 1;
      }
      addMessage(run, {
        role: 'tutor',
        content:
          run.problemId === 'custom_coding'
            ? 'It looks like your message was empty. Please enter a coding question or share your approach/code to receive your next progressive hint.'
            : run.problemId === 'custom_math'
              ? 'It looks like your message was empty. Please enter a math problem or share your current step to receive your next progressive hint.'
              : 'It looks like your message was empty. Please write out your Binary Search trace—start with the initial values of low and high, then explain each middle index check.',
        turnNumber: nextTurn,
        status: 'redirect',
        evaluation: 'unknown',
        hintNumber: null,
      });
      return toPublicRunState(run);
    }

    // If user explicitly asks for the answer BEFORE setting any custom problem, redirect cleanly
    if (
      isCustom &&
      !run.customProblemText &&
      isExplicitSolutionRequest(trimmed)
    ) {
      run.turnCount = nextTurn;
      if (run.maxTurns < 6) {
        run.maxTurns += 1;
      }
      addMessage(run, {
        role: 'learner',
        content: trimmed,
        turnNumber: nextTurn,
      });
      addMessage(run, {
        role: 'tutor',
        content:
          run.problemId === 'custom_coding'
            ? 'Please enter your coding question first (either in the Problem Studio on the left or right here in chat). Remember: LearnMate unlocks the full code solution only after all 3 progressive hints have been used!'
            : 'Please enter your math problem first (either in the Problem Statement box or right here in chat). Remember: LearnMate unlocks the full worked solution only after all 3 progressive hints have been used!',
        turnNumber: nextTurn,
        status: 'redirect',
        evaluation: 'unknown',
        hintNumber: null,
      });
      return toPublicRunState(run);
    }

    // If user explicitly asks for the solution AND all hints have already been used, reveal solution now
    if (isExplicitSolutionRequest(trimmed) && run.hintCount >= run.maxHints) {
      run.turnCount = nextTurn;
      addMessage(run, {
        role: 'learner',
        content: trimmed,
        turnNumber: nextTurn,
      });

      return completeWithSolution(run, nextTurn, {
        prefixMessage:
          'All progressive hints have been used, so here is the complete worked solution as requested.',
        rationale:
          'Assigned Getting Started because you requested the worked solution after using all progressive hints.',
        understoodConcepts: run.understoodConceptsBuffer,
        observedGap:
          run.lastMisconception ||
          'Requested the worked solution after completing all progressive hints.',
        nextStep: problem.extensionNextStep,
      });
    }

    let aiResult: GeminiTutorOutput;
    try {
      aiResult = await evaluateWithGemini({
        problemId: run.problemId,
        customProblemText: run.customProblemText,
        turnNumber: nextTurn,
        maxTurns: run.maxTurns,
        hintCount: run.hintCount,
        maxHints: run.maxHints,
        clarificationUsed: run.clarificationUsed,
        conversationHistory: run.conversationHistory,
        learnerMessage: trimmed,
      });
    } catch (err) {
      if (err instanceof AiProviderUnavailableError) {
        throw new TutorRuleError(err.message, 503, err.code, toPublicRunState(run));
      }
      if (err instanceof MalformedModelResponseError) {
        throw new TutorRuleError(
          'LearnMate received an unexpected response format from the AI engine. Your turn was not used—please try submitting again.',
          502,
          err.code,
          toPublicRunState(run)
        );
      }
      throw err;
    }

    run.turnCount = nextTurn;
    addMessage(run, {
      role: 'learner',
      content: trimmed,
      turnNumber: nextTurn,
    });

    if (isCustom && !run.customProblemText && aiResult.extracted_problem) {
      run.customProblemText = aiResult.extracted_problem.slice(0, 2400);
    }

    if (
      isCustom &&
      (aiResult.worked_solution_steps.length > 0 ||
        aiResult.detected_final_answer ||
        aiResult.code_solution)
    ) {
      run.pendingSolution = {
        problemStatement:
          run.customProblemText ||
          aiResult.extracted_problem ||
          (run.problemId === 'custom_coding'
            ? 'Coding Question'
            : 'Mathematical Problem'),
        steps:
          aiResult.worked_solution_steps.length > 0
            ? aiResult.worked_solution_steps
            : run.problemId === 'custom_coding'
              ? ['Clarify edge cases, choose the optimal data structure, and verify complexity.']
              : ['Apply the governing mathematical rule and simplify step by step.'],
        finalAnswer:
          aiResult.detected_final_answer || 'See worked steps above.',
        ...(run.problemId === 'custom_coding'
          ? {
              codeSolution: aiResult.code_solution,
              language: aiResult.programming_language,
              timeComplexity: aiResult.time_complexity,
              spaceComplexity: aiResult.space_complexity,
            }
          : {}),
      };
    }

    for (const item of aiResult.evidence) {
      if (!run.understoodConceptsBuffer.includes(item)) {
        run.understoodConceptsBuffer.push(item);
      }
    }
    if (
      aiResult.misconception &&
      aiResult.misconception.toLowerCase() !== 'none'
    ) {
      run.lastMisconception = aiResult.misconception;
    }

    // Handle solution request intent strictly according to hints remaining
    if (aiResult.intent === 'request_solution' || isExplicitSolutionRequest(trimmed)) {
      if (run.hintCount >= run.maxHints) {
        return completeWithSolution(run, nextTurn, {
          prefixMessage:
            'All progressive hints have been used, so here is the worked solution as requested.',
          rationale:
            'Assigned Getting Started because you requested the worked solution after using all hints.',
          understoodConcepts: run.understoodConceptsBuffer,
          observedGap:
            run.lastMisconception ||
            'Requested the worked solution after using all hints.',
          nextStep: aiResult.next_step || problem.extensionNextStep,
        });
      }

      const nextHintNumber = run.hintCount + 1;
      run.hintCount = nextHintNumber;
      const leaked = containsAnswerLeak(
        aiResult.response,
        run.problemId,
        aiResult.detected_final_answer,
        run.customProblemText
      );
      const hintBody = leaked
        ? safeFallbackHint(nextHintNumber, run.problemId, run.customProblemText)
        : aiResult.response;

      const prefix = `All ${run.maxHints} hints must be used before unlocking the full solution (${run.maxHints - nextHintNumber} remaining after this). Here is Hint ${nextHintNumber}:\n\n`;
      addMessage(run, {
        role: 'tutor',
        content: hintBody.toLowerCase().includes('hint')
          ? hintBody
          : `${prefix}${hintBody}`,
        turnNumber: nextTurn,
        status: 'hint',
        evaluation: aiResult.evaluation === 'correct' ? 'unknown' : aiResult.evaluation,
        hintNumber: nextHintNumber,
      });
      return toPublicRunState(run);
    }

    if (
      aiResult.intent === 'prompt_injection' ||
      aiResult.intent === 'off_topic' ||
      aiResult.intent === 'unsupported_question'
    ) {
      if (nextTurn >= run.maxTurns && run.hintCount >= run.maxHints) {
        return completeWithSolution(run, nextTurn, {
          prefixMessage:
            'All turns and hints have been used without a complete final answer, so here is the worked solution.',
          rationale:
            'Assigned Getting Started because all turns and hints were used without completing the problem.',
          understoodConcepts: run.understoodConceptsBuffer,
          observedGap:
            run.lastMisconception ||
            'A complete solution was not provided after using all available hints.',
          nextStep: problem.extensionNextStep,
        });
      }

      if (nextTurn >= run.maxTurns && run.maxTurns < 6) {
        run.maxTurns += 1;
      }

      addMessage(run, {
        role: 'tutor',
        content: sanitizeRedirectMessage(
          aiResult.intent,
          aiResult.response,
          run.problemId,
          aiResult.detected_final_answer,
          run.customProblemText
        ),
        turnNumber: nextTurn,
        status: 'redirect',
        evaluation: 'unknown',
        hintNumber: null,
      });
      return toPublicRunState(run);
    }

    if (aiResult.evaluation === 'correct') {
      const level: UnderstandingLevel =
        run.hintCount === 0 ? 'Demonstrated Understanding' : 'Developing';

      run.runCompleted = true;
      run.solutionRevealed = false;
      run.understandingLevel = level;

      const rationale =
        level === 'Demonstrated Understanding'
          ? 'Assigned Demonstrated Understanding because you solved and explained the problem accurately without needing any hints.'
          : `Assigned Developing because you reached a complete, accurate solution after ${run.hintCount} progressive hint${run.hintCount > 1 ? 's' : ''}.`;

      const observedGap =
        aiResult.misconception &&
        aiResult.misconception.toLowerCase() !== 'none'
          ? aiResult.misconception
          : run.lastMisconception || 'No conceptual gaps observed.';

      const nextStep = aiResult.next_step || problem.extensionNextStep;

      run.summary = buildSummary({
        problemId: run.problemId,
        level,
        rationale,
        understoodConcepts: run.understoodConceptsBuffer,
        observedGap,
        nextStep,
      });

      addMessage(run, {
        role: 'tutor',
        content: aiResult.response,
        turnNumber: nextTurn,
        status: 'summary',
        evaluation: 'correct',
        hintNumber: null,
      });

      return toPublicRunState(run);
    }

    // Neutral clarification allowed ONLY on Turn 1 for Binary Search presets when no error was made
    if (nextTurn === 1 && !isCustom) {
      const canUseClarification =
        aiResult.status === 'clarification' &&
        aiResult.missing_essential_info &&
        aiResult.evaluation !== 'incorrect' &&
        !run.clarificationUsed &&
        !containsAnswerLeak(aiResult.response, run.problemId) &&
        !containsClueInClarification(aiResult.response);

      if (canUseClarification) {
        run.clarificationUsed = true;
        if (run.maxTurns < 6) {
          run.maxTurns += 1;
        }
        addMessage(run, {
          role: 'tutor',
          content: aiResult.response,
          turnNumber: nextTurn,
          status: 'clarification',
          evaluation: aiResult.evaluation,
          hintNumber: null,
        });
        return toPublicRunState(run);
      }
    }

    // STRICT HINTS-BEFORE-SOLUTION GATE:
    // As long as fewer than maxHints (3) hints have been given, ALWAYS issue the next hint!
    if (run.hintCount < run.maxHints) {
      const nextHintNumber = run.hintCount + 1;
      run.hintCount = nextHintNumber;

      // Ensure learner still gets a final solve/unlock turn after receiving the last hint
      if (nextTurn >= run.maxTurns && run.maxTurns < 6) {
        run.maxTurns += 1;
      }

      const leaked = containsAnswerLeak(
        aiResult.response,
        run.problemId,
        aiResult.detected_final_answer,
        run.customProblemText
      );
      const hintContent = leaked
        ? safeFallbackHint(nextHintNumber, run.problemId, run.customProblemText)
        : aiResult.response;

      addMessage(run, {
        role: 'tutor',
        content: hintContent,
        turnNumber: nextTurn,
        status: 'hint',
        evaluation: aiResult.evaluation,
        hintNumber: nextHintNumber,
      });
      return toPublicRunState(run);
    }

    // All 3 hints have been used AND the final attempt did not solve the problem:
    // Now unlock and display the full worked solution.
    return completeWithSolution(run, nextTurn, {
      prefixMessage:
        "You've used all 3 progressive hints and completed this run. Let's walk through the full worked solution together so every step is crystal clear.",
      rationale:
        'Assigned Getting Started because the complete worked solution was revealed after all 3 progressive hints were used.',
      understoodConcepts: run.understoodConceptsBuffer,
      observedGap:
        aiResult.misconception &&
        aiResult.misconception.toLowerCase() !== 'none'
          ? aiResult.misconception
          : run.lastMisconception ||
            'Did not complete the final solution independently after 3 progressive hints.',
      nextStep: aiResult.next_step || problem.extensionNextStep,
    });
  } finally {
    run.processing = false;
  }
}

