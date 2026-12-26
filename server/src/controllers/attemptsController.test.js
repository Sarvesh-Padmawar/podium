import test from 'node:test';
import assert from 'node:assert/strict';
import { v2 as cloudinary } from 'cloudinary';
import Attempt from '../models/Attempt.js';
import CoachingProfile from '../models/CoachingProfile.js';
import StreakState from '../models/StreakState.js';
import {
  analyzeAttempt,
  deleteAttempt,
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

    assert.deepEqual(query, {
      _id: 'attempt-id',
      user: 'owner-id',
      pendingDeletion: { $ne: true },
    });
    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.body, { message: 'Attempt not found.' });
  } finally {
    Attempt.findOne = originalFindOne;
  }
});

test('failed video deletion keeps an owner-scoped attempt marked pending deletion', async () => {
  const originalEnvironment = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  const originalFindOneAndUpdate = Attempt.findOneAndUpdate;
  const originalDeleteOne = Attempt.deleteOne;
  const originalDestroy = cloudinary.uploader.destroy;
  let claimFilter;
  let claimUpdate;
  let deleted = false;
  let nextError;

  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret';
  Attempt.findOneAndUpdate = async (filter, update) => {
    claimFilter = filter;
    claimUpdate = update;
    return {
      cloudinaryPublicId: 'podium/owner-id/recording-id',
      pendingDeletion: true,
    };
  };
  Attempt.deleteOne = async () => {
    deleted = true;
    return { deletedCount: 1 };
  };
  cloudinary.uploader.destroy = async () => {
    throw new Error('Cloudinary unavailable');
  };

  try {
    await deleteAttempt(
      {
        validated: { params: { id: 'attempt-id' } },
        user: { _id: 'owner-id' },
      },
      createResponse(),
      (error) => {
        nextError = error;
      },
    );

    assert.deepEqual(claimFilter, {
      _id: 'attempt-id',
      user: 'owner-id',
      status: { $ne: 'analyzing' },
    });
    assert.deepEqual(claimUpdate, { $set: { pendingDeletion: true } });
    assert.equal(nextError.statusCode, 502);
    assert.match(nextError.message, /remains pending deletion/);
    assert.equal(deleted, false);
  } finally {
    Attempt.findOneAndUpdate = originalFindOneAndUpdate;
    Attempt.deleteOne = originalDeleteOne;
    cloudinary.uploader.destroy = originalDestroy;
    if (originalEnvironment.cloudName === undefined) {
      delete process.env.CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.CLOUDINARY_CLOUD_NAME = originalEnvironment.cloudName;
    }
    if (originalEnvironment.apiKey === undefined) {
      delete process.env.CLOUDINARY_API_KEY;
    } else {
      process.env.CLOUDINARY_API_KEY = originalEnvironment.apiKey;
    }
    if (originalEnvironment.apiSecret === undefined) {
      delete process.env.CLOUDINARY_API_SECRET;
    } else {
      process.env.CLOUDINARY_API_SECRET = originalEnvironment.apiSecret;
    }
  }
});

test('successful deletion removes media before recomputing and removing the attempt', async () => {
  const originalEnvironment = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  const originalAttemptFind = Attempt.find;
  const originalFindOneAndUpdate = Attempt.findOneAndUpdate;
  const originalAttemptDeleteOne = Attempt.deleteOne;
  const originalStateFindOneAndUpdate = StreakState.findOneAndUpdate;
  const originalProfileDeleteOne = CoachingProfile.deleteOne;
  const originalDestroy = cloudinary.uploader.destroy;
  const operations = [];
  const response = createResponse();

  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret';
  Attempt.findOneAndUpdate = async (filter) => {
    assert.equal(filter.user, 'owner-id');
    return {
      cloudinaryPublicId: 'podium/owner-id/recording-id',
      pendingDeletion: true,
    };
  };
  Attempt.find = () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    lean() {
      return Promise.resolve([]);
    },
  });
  StreakState.findOneAndUpdate = async () => {
    operations.push('streak');
    return {};
  };
  CoachingProfile.deleteOne = async () => {
    operations.push('profile');
  };
  Attempt.deleteOne = async () => {
    operations.push('record');
    return { deletedCount: 1 };
  };
  cloudinary.uploader.destroy = async (publicId, options) => {
    assert.equal(publicId, 'podium/owner-id/recording-id');
    assert.deepEqual(options, {
      resource_type: 'video',
      type: 'authenticated',
      invalidate: true,
    });
    operations.push('media');
    return { result: 'ok' };
  };

  try {
    await deleteAttempt(
      {
        validated: { params: { id: 'attempt-id' } },
        user: { _id: 'owner-id' },
      },
      response,
      (error) => {
        throw error;
      },
    );

    assert.equal(response.statusCode, 200);
    assert.deepEqual(operations, ['media', 'streak', 'profile', 'record']);
  } finally {
    Attempt.find = originalAttemptFind;
    Attempt.findOneAndUpdate = originalFindOneAndUpdate;
    Attempt.deleteOne = originalAttemptDeleteOne;
    StreakState.findOneAndUpdate = originalStateFindOneAndUpdate;
    CoachingProfile.deleteOne = originalProfileDeleteOne;
    cloudinary.uploader.destroy = originalDestroy;
    if (originalEnvironment.cloudName === undefined) {
      delete process.env.CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.CLOUDINARY_CLOUD_NAME = originalEnvironment.cloudName;
    }
    if (originalEnvironment.apiKey === undefined) {
      delete process.env.CLOUDINARY_API_KEY;
    } else {
      process.env.CLOUDINARY_API_KEY = originalEnvironment.apiKey;
    }
    if (originalEnvironment.apiSecret === undefined) {
      delete process.env.CLOUDINARY_API_SECRET;
    } else {
      process.env.CLOUDINARY_API_SECRET = originalEnvironment.apiSecret;
    }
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
