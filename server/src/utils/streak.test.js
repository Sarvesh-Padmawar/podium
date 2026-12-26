import test from 'node:test';
import assert from 'node:assert/strict';
import { getIstDateString } from './istDate.js';
import {
  buildCalendarDays,
  computeStreak,
} from './streak.js';

function attemptsOnDates(dates, speakingDurationSec = 60) {
  return dates.map((istDate) => ({ istDate, speakingDurationSec }));
}

test('earns one freeze for five practice days in the current streak', () => {
  const result = computeStreak({
    attempts: attemptsOnDates([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]),
    todayIst: '2026-12-05',
  });

  assert.equal(result.currentStreak, 5);
  assert.equal(result.freezesHeld, 1);
  assert.equal(result.freezeProgress, 0);
});

test('caps held freezes at two', () => {
  const dates = Array.from({ length: 15 }, (_, index) => (
    `2026-12-${String(index + 1).padStart(2, '0')}`
  ));
  const result = computeStreak({
    attempts: attemptsOnDates(dates),
    todayIst: '2026-12-15',
  });

  assert.equal(result.currentStreak, 15);
  assert.equal(result.freezesHeld, 2);
  assert.equal(result.freezeProgress, 0);
});

test('one missed day consumes one available freeze and preserves the streak', () => {
  const result = computeStreak({
    attempts: attemptsOnDates([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]),
    todayIst: '2026-12-07',
  });

  assert.equal(result.currentStreak, 5);
  assert.equal(result.freezesHeld, 0);
  assert.deepEqual(result.freezeDatesUsed, ['2026-12-06']);
});

test('one missed day without a freeze resets the streak', () => {
  const result = computeStreak({
    attempts: attemptsOnDates(['2026-12-01']),
    todayIst: '2026-12-03',
  });

  assert.equal(result.currentStreak, 0);
  assert.equal(result.longestStreak, 1);
  assert.equal(result.freezeProgress, 0);
});

test('two missed days with one freeze reset the streak after the first is covered', () => {
  const result = computeStreak({
    attempts: attemptsOnDates([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]),
    todayIst: '2026-12-08',
  });

  assert.equal(result.currentStreak, 0);
  assert.equal(result.freezesHeld, 0);
  assert.deepEqual(result.freezeDatesUsed, ['2026-12-06']);
});

test('IST midnight converts 23:59 and 00:01 into consecutive practice dates', () => {
  const beforeMidnight = getIstDateString(new Date('2026-12-20T18:29:00.000Z'));
  const afterMidnight = getIstDateString(new Date('2026-12-20T18:31:00.000Z'));
  const result = computeStreak({
    attempts: attemptsOnDates([beforeMidnight, afterMidnight]),
    todayIst: afterMidnight,
  });

  assert.equal(beforeMidnight, '2026-12-20');
  assert.equal(afterMidnight, '2026-12-21');
  assert.equal(result.currentStreak, 2);
});

test('recomputing the same attempt history returns the same freeze ledger', () => {
  const input = {
    attempts: attemptsOnDates([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]),
    todayIst: '2026-12-07',
  };

  const firstResult = computeStreak(input);
  const secondResult = computeStreak(input);

  assert.deepEqual(secondResult, firstResult);
  assert.deepEqual(secondResult.freezeDatesUsed, ['2026-12-06']);
});

test('removing an attempt recomputes and can break the current streak', () => {
  const attempts = attemptsOnDates(['2026-12-01', '2026-12-02']);
  const beforeDeletion = computeStreak({
    attempts,
    todayIst: '2026-12-03',
  });
  const afterDeletion = computeStreak({
    attempts: attempts.filter((attempt) => attempt.istDate !== '2026-12-02'),
    todayIst: '2026-12-03',
  });

  assert.equal(beforeDeletion.currentStreak, 2);
  assert.equal(afterDeletion.currentStreak, 0);
});

test('only attempts of at least 30 seconds qualify as practice', () => {
  const result = computeStreak({
    attempts: [
      {
        istDate: '2026-12-01',
        speakingDurationSec: 29,
        status: 'analyzed',
      },
      {
        istDate: '2026-12-02',
        speakingDurationSec: 30,
        status: 'failed',
      },
      {
        istDate: '2026-12-02',
        speakingDurationSec: 60,
        status: 'analyzed',
      },
    ],
    todayIst: '2026-12-02',
  });

  assert.equal(result.currentStreak, 1);
  assert.equal(result.lastPracticeDate, '2026-12-02');
});

test('calendar distinguishes pre-signup, missed, practiced, frozen, and future days', () => {
  const result = buildCalendarDays({
    attempts: attemptsOnDates(['2026-12-03']),
    accountCreatedAt: new Date('2026-12-02T12:00:00.000Z'),
    month: '2026-12',
    todayIst: '2026-12-05',
    freezeDatesUsed: ['2026-12-04'],
  });

  assert.deepEqual(
    result.days.slice(0, 6).map(({ status }) => status),
    ['none', 'missed', 'practiced', 'freeze', 'missed', 'future'],
  );
  assert.equal(result.daysPracticedThisMonth, 1);
});
