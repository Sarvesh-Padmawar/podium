import test from 'node:test';
import assert from 'node:assert/strict';
import { requireHandle } from './requireHandle.js';

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('blocks practice access until the user has a handle', () => {
  const response = createResponse();
  let continued = false;

  requireHandle({ user: { handle: null } }, response, () => {
    continued = true;
  });

  assert.equal(continued, false);
  assert.equal(response.statusCode, 403);
});

test('allows practice access when the user has a handle', () => {
  const response = createResponse();
  let continued = false;

  requireHandle({ user: { handle: 'speaker_1' } }, response, () => {
    continued = true;
  });

  assert.equal(continued, true);
});
