import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MalformedModelResponseError,
  parseAndValidateGeminiOutput,
} from './geminiTutor.ts';

function validHintOutput(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    status: 'hint',
    evaluation: 'unknown',
    intent: 'attempt',
    missing_essential_info: false,
    misconception: '',
    response: 'Start by identifying the relevant information.',
    hint_number: 1,
    understanding_level: null,
    evidence: [],
    next_step: null,
    run_completed: false,
    extracted_problem: null,
    detected_final_answer: null,
    worked_solution_steps: [],
    code_solution: null,
    programming_language: null,
    time_complexity: null,
    space_complexity: null,
    ...overrides,
  });
}

test('parses a bounded, valid hint response', () => {
  const parsed = parseAndValidateGeminiOutput(validHintOutput());

  assert.equal(parsed.status, 'hint');
  assert.equal(parsed.hint_number, 1);
  assert.equal(parsed.run_completed, false);
  assert.deepEqual(parsed.evidence, []);
});

test('rejects a hint response without a valid hint number', () => {
  assert.throws(
    () => parseAndValidateGeminiOutput(validHintOutput({ hint_number: null })),
    MalformedModelResponseError
  );
});

test('rejects invalid booleans and oversized evidence arrays', () => {
  assert.throws(
    () =>
      parseAndValidateGeminiOutput(
        validHintOutput({ run_completed: 'false' })
      ),
    MalformedModelResponseError
  );
  assert.throws(
    () =>
      parseAndValidateGeminiOutput(
        validHintOutput({ evidence: Array.from({ length: 7 }, () => 'fact') })
      ),
    MalformedModelResponseError
  );
});

test('rejects oversized or malformed model responses', () => {
  assert.throws(
    () => parseAndValidateGeminiOutput('x'.repeat(24001)),
    MalformedModelResponseError
  );
  assert.throws(
    () => parseAndValidateGeminiOutput('{invalid json'),
    MalformedModelResponseError
  );
});
