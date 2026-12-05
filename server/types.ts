export type ProblemId =
  | 'custom_math'
  | 'custom_coding'
  | 'target_31'
  | 'target_8'
  | 'target_25';

export type TutorStatus =
  | 'hint'
  | 'clarification'
  | 'summary'
  | 'solution'
  | 'redirect';

export type EvaluationOutcome =
  | 'correct'
  | 'partially_correct'
  | 'incorrect'
  | 'unknown';

export type UnderstandingLevel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export interface ProblemDefinition {
  id: ProblemId;
  title: string;
  subtitle: string;
  difficulty: string;
  array: number[];
  target: number;
  questions: string[];
  referenceSolution: ReferenceSolution;
  hint1Guidance: string;
  hint2Guidance: string;
  extensionNextStep: string;
}

export type LearnerIntent =
  | 'attempt'
  | 'empty'
  | 'off_topic'
  | 'prompt_injection'
  | 'unsupported_question'
  | 'request_solution';

export interface ChatMessage {
  id: string;
  role: 'learner' | 'tutor';
  content: string;
  turnNumber: number;
  status?: TutorStatus;
  hintNumber?: number | null;
  evaluation?: EvaluationOutcome;
  timestamp: number;
}

export interface UnderstandingSummary {
  level: UnderstandingLevel;
  rationale: string;
  understoodConcepts: string[];
  observedGap: string;
  nextStep: string;
}

export interface ReferenceStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
}

export interface ReferenceSolution {
  steps: ReferenceStep[];
  target: number;
  foundAtIndex: number;
  middleElementsInspected: number;
  searchSuccessful: boolean;
}

export interface CustomWorkedSolution {
  problemStatement: string;
  steps: string[];
  finalAnswer: string;
  codeSolution?: string | null;
  language?: string | null;
  timeComplexity?: string | null;
  spaceComplexity?: string | null;
}

export interface RunState {
  runId: string;
  problemId: ProblemId;
  customProblemText: string | null;
  turnCount: number;
  maxTurns: number;
  hintCount: number;
  maxHints: number;
  clarificationUsed: boolean;
  conversationHistory: ChatMessage[];
  understandingLevel: UnderstandingLevel | null;
  summary: UnderstandingSummary | null;
  runCompleted: boolean;
  solutionRevealed: boolean;
  referenceSolution: ReferenceSolution | null;
  customWorkedSolution: CustomWorkedSolution | null;
}

export interface InternalRunState extends RunState {
  createdAt: number;
  updatedAt: number;
  processing: boolean;
  lastMisconception: string | null;
  understoodConceptsBuffer: string[];
  pendingSolution: CustomWorkedSolution | null;
}

export interface GeminiTutorOutput {
  status: TutorStatus;
  evaluation: EvaluationOutcome;
  intent: LearnerIntent;
  missing_essential_info: boolean;
  misconception: string;
  response: string;
  hint_number: number | null;
  understanding_level: UnderstandingLevel | null;
  evidence: string[];
  next_step: string | null;
  run_completed: boolean;
  extracted_problem: string | null;
  detected_final_answer: string | null;
  worked_solution_steps: string[];
  code_solution: string | null;
  programming_language: string | null;
  time_complexity: string | null;
  space_complexity: string | null;
}
