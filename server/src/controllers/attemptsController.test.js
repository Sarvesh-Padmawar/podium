import test from 'node:test';
import assert from 'node:assert/strict';
import Attempt from '../models/Attempt.js';
import {
  analyzeAttempt,
  getAnalysisFailureMessage,
  getAttempt,
} from './attemptsController.js';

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
    set() {
      return this;
    },
  };
}

test('does not return an attempt when it is not owned by the authenticated user', async () => {
  const originalFindOne = Attempt.findOne;
  let query;
  Attempt.findOne = (filter) => {
    query = filter;
    return Promise.resolve(null);
  };
  const response = createResponse();

  try {
    await getAttempt(
      {
        validated: { params: { id: 'attempt-id' } },
        user: { _id: 'owner-id' },
      },
      response,
      (error) => {
        throw error;
      },
    );

    assert.deepEqual(query, { _id: 'attempt-id', user: 'owner-id' });
    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.body, { message: 'Attempt not found.' });
  } finally {
    Attempt.findOne = originalFindOne;
  }
});

test('rejects a duplicate analysis request while the attempt is already analyzing', async () => {
  const originalFindOne = Attempt.findOne;
  Attempt.findOne = () => Promise.resolve({
    status: 'analyzing',
    analysisStartedAt: new Date(),
  });
  const response = createResponse();

  try {
    await analyzeAttempt(
      {
        validated: { params: { id: 'attempt-id' } },
        user: { _id: 'owner-id', id: 'owner-id' },
      },
      response,
      (error) => {
        throw error;
      },
    );

    assert.equal(response.statusCode, 409);
    assert.match(response.body.message, /already being analyzed/);
  } finally {
    Attempt.findOne = originalFindOne;
  }
});

test('maps Gemini HTTP failures to actionable messages without exposing provider details', () => {
  const forbiddenMessage = getAnalysisFailureMessage({
    status: 403,
    message: 'secret response body',
  });

  assert.match(getAnalysisFailureMessage({ status: 403 }), /API key or project access/);
  assert.match(getAnalysisFailureMessage({ status: 400 }), /model, video format/);
  assert.match(getAnalysisFailureMessage({ status: 429 }), /quota or rate limit/);
  assert.match(getAnalysisFailureMessage({ status: 503 }), /temporarily unavailable/);
  assert.match(
    getAnalysisFailureMessage({ analysisStage: 'transcription' }),
    /transcription failed without an HTTP response/,
  );
  assert.equal(forbiddenMessage.includes('secret response body'), false);
});
