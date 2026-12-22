import test from 'node:test';
import assert from 'node:assert/strict';
import { consumeAnalysisRateLimit } from './analysisRateLimit.js';

test('allows three analyses per user and rejects the next request in the window', () => {
  const userId = `analysis-limit-test-${Date.now()}`;

  assert.equal(consumeAnalysisRateLimit(userId), 0);
  assert.equal(consumeAnalysisRateLimit(userId), 0);
  assert.equal(consumeAnalysisRateLimit(userId), 0);
  assert.ok(consumeAnalysisRateLimit(userId) > 0);
});
