import type {
  CustomWorkedSolution,
  ProblemDefinition,
  ProblemId,
  ReferenceSolution,
} from './types.ts';

export const LEARNING_TOPIC = 'Mathematics, Coding & Algorithms';

export const GENERAL_MATH_GUIDE_TEXT = `
Topic: Universal Mathematical Problem Solving (Hints-First Method)

LearnMate helps you reason through any math problem—Algebra, Calculus, Geometry, Trigonometry, Probability, Number Theory, or Word Problems—without spoiling the answer.

4-Step Mathematical Reasoning Framework:
1. Understand the Given: List known values, constraints, equations, and what the problem asks you to find.
2. Choose a Strategy or Formula: Identify the relevant rule, identity, derivative/integral rule, or theorem.
3. Work Step by Step: Simplify or transform one step at a time, checking signs, units, and edge cases.
4. Verify Your Answer: Plug your result back into the original problem or check domain constraints.
`.trim();

export const GENERAL_CODING_GUIDE_TEXT = `
Topic: Universal Coding Problem Solving (Hints-First Method)

LearnMate helps you reason through any coding question—Data Structures & Algorithms (Arrays, Strings, Hash Maps, Two Pointers, Sliding Window, Trees, Graphs, Dynamic Programming), Debugging, Complexity Analysis, or Language Implementation—without spoiling the solution code.

4-Step Coding Reasoning Framework:
1. Clarify Inputs, Outputs & Edge Cases: List input types, constraints, empty/single-element inputs, and expected return values.
2. Choose Data Structure & Approach: Identify a pattern (hash map, two pointers, sliding window, stack/queue, recursion/DP, BFS/DFS, or binary search) or start from brute force and optimize.
3. Write & Trace Code Step by Step: Implement or dry-run the core loop, state transitions, and base cases on a concrete example.
4. Analyze Complexity & Verify: State time and space complexity (Big-O) and test boundary cases.
`.trim();

export const CONCEPT_CARD_TEXT = `
Topic: Binary Search

Binary Search is an efficient searching algorithm used to find an element in a sorted collection.
It works by repeatedly dividing the search range into two halves.

For an ascending sorted array:
1. Set low to the first index.
2. Set high to the last index.
3. Calculate mid = floor((low + high) / 2).
4. Compare the middle element with the target.
5. If the middle element is smaller than the target, update low = mid + 1.
6. If the middle element is greater than the target, update high = mid - 1.
7. Repeat while low <= high.
8. If low > high, the target is not present.

Important concepts:
- The input must be sorted.
- Array indexing starts at zero.
- Each iteration eliminates approximately half the remaining search range.
- Time complexity: O(log n).
- Auxiliary space: O(1) for the iterative approach.
`.trim();

export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
export const PRACTICE_TARGET = 31;

const STANDARD_QUESTIONS = [
  'Initial values of low and high.',
  'Mid index and corresponding array element in every iteration.',
  'How low or high changes after each comparison.',
  'Final index where the target is found (or why search stops).',
  'Number of middle elements inspected.',
];

export const PROBLEMS: Record<ProblemId, ProblemDefinition> = {
  custom_math: {
    id: 'custom_math',
    title: 'Any Math Problem · Open AI Solver',
    subtitle: 'Enter any Algebra, Calculus, Geometry, or Word Problem',
    difficulty: 'Universal Math',
    array: [],
    target: 0,
    questions: [
      'Identify what is given and what you need to find.',
      'Choose an equation, formula, or theorem to start.',
      'Show your intermediate calculation step by step.',
      'State and verify your final answer.',
    ],
    referenceSolution: {
      steps: [],
      target: 0,
      foundAtIndex: -1,
      middleElementsInspected: 0,
      searchSuccessful: true,
    },
    hint1Guidance:
      'Give a high-level strategic hint: help the learner identify the starting formula, setup, or first algebraic/calculus operation without computing the final result.',
    hint2Guidance:
      'Provide a more concrete intermediate nudge: guide them through the next transformation or catch their exact arithmetic/algebraic error without giving away the final answer.',
    extensionNextStep:
      'Try another math problem (for example, a quadratic equation, derivative, or probability question) and aim to solve it using fewer hints.',
  },
  custom_coding: {
    id: 'custom_coding',
    title: 'Any Coding Question · Open AI Solver',
    subtitle: 'Enter any DSA, Algorithm, Debugging, or Coding Interview Problem',
    difficulty: 'Universal Coding',
    array: [],
    target: 0,
    questions: [
      'Identify inputs, outputs, constraints, and edge cases.',
      'Choose a data structure or algorithmic approach.',
      'Write or trace your code / pseudocode step by step.',
      'State time & space complexity and verify an example.',
    ],
    referenceSolution: {
      steps: [],
      target: 0,
      foundAtIndex: -1,
      middleElementsInspected: 0,
      searchSuccessful: true,
    },
    hint1Guidance:
      'Give a high-level strategic hint: help the learner spot the key constraint, edge case, or candidate data structure/pattern (e.g., hash map, two pointers, stack, recursion) without writing the solution code.',
    hint2Guidance:
      'Provide a more concrete intermediate nudge: guide them through the loop invariant, state transition, base case, or pinpoint the exact bug in their logic without giving away the full working code.',
    extensionNextStep:
      'Try another coding question (for example, sliding window, tree traversal, dynamic programming, or debugging) and aim to solve it using fewer hints.',
  },
  target_31: {
    id: 'target_31',
    title: 'Mission 01 · Standard Convergence',
    subtitle: 'Find target 31 in the upper-middle half',
    difficulty: 'Core Problem',
    array: PRACTICE_ARRAY,
    target: 31,
    questions: [
      'Initial values of low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final index where the target is found.',
      'Number of middle elements inspected.',
    ],
    referenceSolution: {
      steps: [
        {
          iteration: 1,
          low: 0,
          high: 8,
          mid: 4,
          value: 23,
          decision: 'Target is greater. Set low = 5',
        },
        {
          iteration: 2,
          low: 5,
          high: 8,
          mid: 6,
          value: 38,
          decision: 'Target is smaller. Set high = 5',
        },
        {
          iteration: 3,
          low: 5,
          high: 5,
          mid: 5,
          value: 31,
          decision: 'Target found',
        },
      ],
      target: 31,
      foundAtIndex: 5,
      middleElementsInspected: 3,
      searchSuccessful: true,
    },
    hint1Guidance:
      'Guide the learner toward calculating the first middle index using floor((low + high) / 2) and comparing Array[mid] with 31. Do NOT reveal mid=4, Array[4]=23, mid=6, or final index 5.',
    hint2Guidance:
      'Help the learner narrow the remaining search range (updating low = mid + 1 or high = mid - 1) based on the first comparison without directly revealing final index 5 or the full remaining sequence.',
    extensionNextStep:
      'Extension challenge: Switch to Mission 03 (Target 25) or test yourself with a custom math problem in Any Math Problem mode.',
  },
  target_8: {
    id: 'target_8',
    title: 'Mission 02 · Left-Half Reduction',
    subtitle: 'Trace target 8 using high = mid - 1',
    difficulty: 'Practice Variant',
    array: PRACTICE_ARRAY,
    target: 8,
    questions: STANDARD_QUESTIONS,
    referenceSolution: {
      steps: [
        {
          iteration: 1,
          low: 0,
          high: 8,
          mid: 4,
          value: 23,
          decision: 'Target is smaller. Set high = 3',
        },
        {
          iteration: 2,
          low: 0,
          high: 3,
          mid: 1,
          value: 8,
          decision: 'Target found',
        },
      ],
      target: 8,
      foundAtIndex: 1,
      middleElementsInspected: 2,
      searchSuccessful: true,
    },
    hint1Guidance:
      'Guide the learner toward computing the first middle index floor((0 + 8) / 2) and comparing Array[mid] with target 8. Do NOT reveal mid=4, Array[4]=23, or final index 1.',
    hint2Guidance:
      'Help the learner update high = mid - 1 after seeing the middle element is larger than 8, then recompute mid on the left sub-range without directly giving index 1.',
    extensionNextStep:
      'Extension challenge: Try Mission 03 (Target 25) to trace an unsuccessful search where low exceeds high.',
  },
  target_25: {
    id: 'target_25',
    title: 'Mission 03 · Absent Target Termination',
    subtitle: 'Prove target 25 is missing when low > high',
    difficulty: 'Extension Challenge',
    array: PRACTICE_ARRAY,
    target: 25,
    questions: [
      'Initial values of low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final loop termination condition showing the target is not present.',
      'Number of middle elements inspected.',
    ],
    referenceSolution: {
      steps: [
        {
          iteration: 1,
          low: 0,
          high: 8,
          mid: 4,
          value: 23,
          decision: 'Target is greater. Set low = 5',
        },
        {
          iteration: 2,
          low: 5,
          high: 8,
          mid: 6,
          value: 38,
          decision: 'Target is smaller. Set high = 5',
        },
        {
          iteration: 3,
          low: 5,
          high: 5,
          mid: 5,
          value: 31,
          decision: 'Target is smaller. Set high = 4 (low > high, not present)',
        },
      ],
      target: 25,
      foundAtIndex: -1,
      middleElementsInspected: 3,
      searchSuccessful: false,
    },
    hint1Guidance:
      'Guide the learner to calculate the first mid = floor((0 + 8) / 2) and compare Array[mid] with 25 without revealing mid=4 or later steps.',
    hint2Guidance:
      'Help the learner narrow the range after the first comparison and observe what happens to low and high when the remaining single-element range still does not equal 25.',
    extensionNextStep:
      'Extension challenge: Explain why Binary Search requires O(log n) comparisons in the worst case when a target is absent from an n-element sorted array.',
  },
};

export const REFERENCE_SOLUTION: ReferenceSolution =
  PROBLEMS.target_31.referenceSolution;

export function isCustomProblemMode(problemId: ProblemId): boolean {
  return problemId === 'custom_math' || problemId === 'custom_coding';
}

export function isValidProblemId(value: unknown): value is ProblemId {
  return (
    typeof value === 'string' &&
    (value === 'custom_math' ||
      value === 'custom_coding' ||
      value === 'target_31' ||
      value === 'target_8' ||
      value === 'target_25')
  );
}

export function getProblemDefinition(problemId: ProblemId): ProblemDefinition {
  return PROBLEMS[problemId] ?? PROBLEMS.custom_math;
}

export function formatReferenceSolutionMessage(
  problemId: ProblemId,
  prefix?: string,
  customSolution?: CustomWorkedSolution | null
): string {
  if (isCustomProblemMode(problemId)) {
    const steps = customSolution?.steps ?? [];
    const finalAns = customSolution?.finalAnswer ?? 'See worked steps above.';
    const probText =
      customSolution?.problemStatement ||
      (problemId === 'custom_coding'
        ? 'your coding question'
        : 'your mathematical problem');

    const lines = [
      prefix ? `${prefix}\n` : '',
      `Here is the complete worked solution for: ${probText}`,
      '',
      ...(steps.length > 0
        ? steps.map((step, i) => `${i + 1}. ${step}`)
        : ['Review the solution details below.']),
      '',
      ...(customSolution?.codeSolution
        ? [
            `Reference Code${customSolution.language ? ` (${customSolution.language})` : ''}:`,
            '```' + (customSolution.language || '').toLowerCase(),
            customSolution.codeSolution,
            '```',
            '',
          ]
        : []),
      ...(customSolution?.timeComplexity || customSolution?.spaceComplexity
        ? [
            `Complexity: ${[
              customSolution.timeComplexity
                ? `Time ${customSolution.timeComplexity}`
                : '',
              customSolution.spaceComplexity
                ? `Space ${customSolution.spaceComplexity}`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}`,
          ]
        : []),
      `Final Answer: ${finalAns}`,
    ].filter((line, idx) => !(idx === 0 && line === ''));

    return lines.join('\n');
  }

  const problem = getProblemDefinition(problemId);
  const sol = problem.referenceSolution;

  const lines = [
    prefix ? `${prefix}\n` : '',
    `Here is the worked Binary Search trace for target ${sol.target} in ${JSON.stringify(problem.array)}:`,
    '',
    ...sol.steps.map(
      (s) =>
        `• Iteration ${s.iteration}: low = ${s.low}, high = ${s.high} → mid = floor((${s.low} + ${s.high}) / 2) = ${s.mid}, Array[${s.mid}] = ${s.value}. ${s.decision}.`
    ),
    '',
    sol.searchSuccessful
      ? `Final result: Target ${sol.target} is found at index ${sol.foundAtIndex} after inspecting ${sol.middleElementsInspected} middle elements.`
      : `Final result: Target ${sol.target} is not present (loop terminates when low > high) after inspecting ${sol.middleElementsInspected} middle elements.`,
  ].filter((line, idx) => !(idx === 0 && line === ''));

  return lines.join('\n');
}
