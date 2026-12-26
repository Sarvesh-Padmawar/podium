import test from 'node:test';
import assert from 'node:assert/strict';
import Attempt from '../models/Attempt.js';
import StreakState from '../models/StreakState.js';
import { recomputeStreak } from './streakService.js';

test('repeated persistence replaces the same freeze-date ledger instead of spending twice', async () => {
  const originalAttemptFind = Attempt.find;
  const originalStateFindOneAndUpdate = StreakState.findOneAndUpdate;
  const writes = [];
  Attempt.find = () => ({
    select() {
      return this;
    },
    lean() {
      return Promise.resolve([
        { istDate: '2026-12-01', speakingDurationSec: 60 },
        { istDate: '2026-12-02', speakingDurationSec: 60 },
        { istDate: '2026-12-03', speakingDurationSec: 60 },
        { istDate: '2026-12-04', speakingDurationSec: 60 },
        { istDate: '2026-12-05', speakingDurationSec: 60 },
      ]);
    },
  });
  StreakState.findOneAndUpdate = async (filter, update, options) => {
    writes.push({ filter, update, options });
    return update.$set;
  };

  try {
    const now = new Date('2026-12-07T12:00:00.000Z');
    const first = await recomputeStreak('user-id', now);
    const second = await recomputeStreak('user-id', now);

    assert.deepEqual(second, first);
    assert.deepEqual(writes[0].update.$set.freezeDatesUsed, ['2026-12-06']);
    assert.deepEqual(writes[1].update.$set.freezeDatesUsed, ['2026-12-06']);
    assert.equal(writes[1].options.upsert, true);
  } finally {
    Attempt.find = originalAttemptFind;
    StreakState.findOneAndUpdate = originalStateFindOneAndUpdate;
  }
});
