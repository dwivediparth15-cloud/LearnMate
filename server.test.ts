import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from './server.ts';

test('API validates run input, returns security headers, and rate-limits starts', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const postStart = (body: string) =>
    fetch(`${baseUrl}/api/tutor/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });

  const headersResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(headersResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headersResponse.headers.get('x-frame-options'), 'DENY');
  assert.equal(headersResponse.headers.get('x-powered-by'), null);

  const invalidProblem = await postStart(
    JSON.stringify({ problemId: 'not-a-problem' })
  );
  assert.equal(invalidProblem.status, 400);
  assert.equal((await invalidProblem.json()).code, 'INVALID_PROBLEM_ID');

  const oversizedProblem = await postStart(
    JSON.stringify({ customProblemText: 'x'.repeat(2401) })
  );
  assert.equal(oversizedProblem.status, 400);
  assert.equal((await oversizedProblem.json()).code, 'INVALID_CUSTOM_PROBLEM');

  const malformedJson = await postStart('{');
  assert.equal(malformedJson.status, 400);
  assert.equal((await malformedJson.json()).code, 'INVALID_JSON');

  for (let request = 0; request < 18; request += 1) {
    const response = await postStart(JSON.stringify({ problemId: 'target_31' }));
    assert.equal(response.status, 201);
  }

  const rateLimited = await postStart(JSON.stringify({ problemId: 'target_31' }));
  assert.equal(rateLimited.status, 429);
  assert.equal((await rateLimited.json()).code, 'RATE_LIMITED');
  assert.ok(Number(rateLimited.headers.get('retry-after')) > 0);
});
