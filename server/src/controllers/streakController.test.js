import test from 'node:test';
import assert from 'node:assert/strict';
import Attempt from '../models/Attempt.js';
import StreakState from '../models/StreakState.js';
import { getStreak, getStreakCalendar } from './streakController.js';
import { getIstDateString } from '../utils/istDate.js';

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

async function withAttempts(attempts, run) {
  const originalAttemptFind = Attempt.find;
  const originalStateFindOneAndUpdate = StreakState.findOneAndUpdate;
  Attempt.find = () => ({
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(attempts);
    },
  });
  StreakState.findOneAndUpdate = async (filter, update) => ({
    user: filter.user,
    ...update.$set,
  });

  try {
    await run();
  } finally {
    Attempt.find = originalAttemptFind;
    StreakState.findOneAndUpdate = originalStateFindOneAndUpdate;
  }
}

test('GET streak returns the required summary and reports a practice today as lit', async () => {
  const todayIst = getIstDateString();
  const response = createResponse();

  await withAttempts(
    [{ istDate: todayIst, speakingDurationSec: 30 }],
    () => getStreak(
      { user: { _id: 'user-id' } },
      response,
      (error) => {
        throw error;
      },
    ),
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    currentStreak: 1,
    longestStreak: 1,
    freezesHeld: 0,
    freezeProgress: 1,
    state: 'lit',
    todayIst,
  });
});

test('calendar GET uses the validated month and signup date boundary', async () => {
  const todayIst = getIstDateString();
  const month = todayIst.slice(0, 7);
  const response = createResponse();

  await withAttempts(
    [{ istDate: todayIst, speakingDurationSec: 60 }],
    () => getStreakCalendar(
      {
        user: { _id: 'user-id', createdAt: new Date(`${month}-01T00:00:00.000Z`) },
        validated: { query: { month } },
      },
      response,
      (error) => {
        throw error;
      },
    ),
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.month, month);
  assert.equal(response.body.daysPracticedThisMonth, 1);
  assert.ok(response.body.days.every(({ status }) => (
    ['practiced', 'freeze', 'missed', 'future', 'none'].includes(status)
  )));
});
