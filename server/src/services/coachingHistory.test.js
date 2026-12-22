import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCoachingHistoryBlock,
  calculateScoreDelta,
} from './coachingHistory.js';

function scorecard(structure, content, delivery, mistakes = [], focus = 'Improve opening') {
  return {
    structureScore: { score: structure, feedback: 'Structure feedback.' },
    contentScore: { score: content, feedback: 'Content feedback.' },
    deliveryScore: { score: delivery, feedback: 'Delivery feedback.' },
    mistakes: mistakes.map((tag) => ({
      timestampSeconds: 1,
      tag,
      explanation: 'Observed.',
      improvedRewrite: 'Rephrase.',
    })),
    focusForNext: focus,
  };
}

test('calculates previous-attempt score deltas', () => {
  assert.deepEqual(
    calculateScoreDelta(
      scorecard(8, 7, 9),
      scorecard(6, 7, 8),
    ),
    { structure: 2, content: 0, delivery: 1 },
  );
});

test('formats same-track history and cross-track average without mixing scores', () => {
  const previousPlacement = {
    track: 'placement_hr',
    takeNumber: 2,
    analyzedAt: new Date('2026-12-21T00:00:00.000Z'),
    scorecard: scorecard(6, 6, 7, ['filler_words'], 'Reduce fillers'),
  };
  const previousTech = {
    track: 'tech_60s',
    takeNumber: 1,
    analyzedAt: new Date('2026-12-20T00:00:00.000Z'),
    scorecard: scorecard(9, 9, 9, ['monotone']),
  };
  const block = buildCoachingHistoryBlock(
    {
      track: 'placement_hr',
      scorecard: scorecard(8, 7, 9, ['filler_words']),
    },
    [previousTech, previousPlacement],
  );

  assert.match(block, /First attempt: false/);
  assert.match(block, /Track scope: placement_hr/);
  assert.match(block, /structure: \+2/);
  assert.match(block, /content: \+1/);
  assert.match(block, /delivery: \+2/);
  assert.match(block, /2026-12-20 tech_60s/);
  assert.match(block, /filler_words: 1/);
});

test('handles a first same-track attempt even when cross-track history exists', () => {
  const block = buildCoachingHistoryBlock(
    {
      track: 'placement_hr',
      scorecard: scorecard(7, 7, 7),
    },
    [{
      track: 'tech_60s',
      takeNumber: 1,
      analyzedAt: new Date('2026-12-20T00:00:00.000Z'),
      scorecard: scorecard(9, 9, 9, ['monotone']),
    }],
  );

  assert.match(block, /First attempt: true/);
  assert.match(block, /unavailable \(first same-track attempt\)/);
  assert.match(block, /unavailable \(no same-track history\)/);
  assert.doesNotMatch(block, /Current vs previous same-track attempt:\n  structure:/);
});
