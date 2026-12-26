import test from 'node:test';
import assert from 'node:assert/strict';
import Attempt from '../models/Attempt.js';
import CoachingProfile from '../models/CoachingProfile.js';
import { recomputeCoachingProfile } from './coachingProfileService.js';

test('rebuilds the coaching profile only from remaining analyzed attempts', async () => {
  const originalAttemptFind = Attempt.find;
  const originalProfileFindOneAndUpdate = CoachingProfile.findOneAndUpdate;
  let query;
  let update;
  Attempt.find = (filter) => {
    query = filter;
    return {
      sort() {
        return this;
      },
      lean() {
        return Promise.resolve([
          {
            track: 'tech_60s',
            analyzedAt: new Date('2026-12-01T12:00:00.000Z'),
            scorecard: {
              mistakes: [{ tag: 'filler_words' }],
              structureScore: { score: 8 },
              contentScore: { score: 7 },
              deliveryScore: { score: 9 },
              focusForNext: 'Use a clear opening.',
            },
          },
        ]);
      },
    };
  };
  CoachingProfile.findOneAndUpdate = async (filter, profileUpdate) => {
    update = { filter, profileUpdate };
    return profileUpdate.$set;
  };

  try {
    await recomputeCoachingProfile('user-id');

    assert.deepEqual(query, {
      user: 'user-id',
      status: 'analyzed',
      pendingDeletion: { $ne: true },
    });
    assert.deepEqual(update.profileUpdate.$set.tagCounts, { filler_words: 1 });
    assert.deepEqual(update.profileUpdate.$set.strengths, ['structure', 'delivery']);
    assert.equal(update.profileUpdate.$set.rollingAverages.sampleCount, 1);
    assert.equal(update.profileUpdate.$set.lastFocus, 'Use a clear opening.');
  } finally {
    Attempt.find = originalAttemptFind;
    CoachingProfile.findOneAndUpdate = originalProfileFindOneAndUpdate;
  }
});
