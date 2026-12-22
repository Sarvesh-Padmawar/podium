import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSpeechMetrics } from './speechMetrics.js';

test('calculates word count, speaking rate, fillers, and timestamp gaps', () => {
  const metrics = calculateSpeechMetrics([
    { startSeconds: 0, endSeconds: 1, text: 'Um, I actually think' },
    { startSeconds: 1.5, endSeconds: 2.5, text: 'you know, practice.' },
  ]);

  assert.equal(metrics.wordCount, 7);
  assert.equal(metrics.speakingTimeSec, 2);
  assert.equal(metrics.wpm, 210);
  assert.equal(metrics.fillerWordCount, 3);
  assert.deepEqual(metrics.fillerBreakdown, {
    um: 1,
    uh: 0,
    like: 0,
    'you know': 1,
    basically: 0,
    actually: 1,
    so: 0,
  });
  assert.equal(metrics.pauseCount, 1);
  assert.equal(metrics.totalPauseDurationSec, 0.5);
  assert.deepEqual(metrics.pauses, [
    { startSeconds: 1, endSeconds: 1.5, durationSeconds: 0.5 },
  ]);
});

test('merges overlapping speech intervals and returns zero WPM for no speech', () => {
  const overlappingMetrics = calculateSpeechMetrics([
    { startSeconds: 0, endSeconds: 2, text: 'one two' },
    { startSeconds: 1, endSeconds: 3, text: 'three' },
  ]);
  const emptyMetrics = calculateSpeechMetrics([]);

  assert.equal(overlappingMetrics.speakingTimeSec, 3);
  assert.equal(overlappingMetrics.pauseCount, 0);
  assert.equal(emptyMetrics.wordCount, 0);
  assert.equal(emptyMetrics.wpm, 0);
  assert.equal(emptyMetrics.fillerWordCount, 0);
});

test('counts every supported filler, including the two-word phrase', () => {
  const metrics = calculateSpeechMetrics([
    {
      startSeconds: 0,
      endSeconds: 2,
      text: 'Uh, like, you know, basically, actually, so.',
    },
  ]);

  assert.equal(metrics.wordCount, 7);
  assert.equal(metrics.fillerWordCount, 6);
  assert.deepEqual(metrics.fillerBreakdown, {
    um: 0,
    uh: 1,
    like: 1,
    'you know': 1,
    basically: 1,
    actually: 1,
    so: 1,
  });
});

test('rejects invalid transcript segment timing', () => {
  assert.throws(
    () => calculateSpeechMetrics([
      { startSeconds: 2, endSeconds: 1, text: 'invalid' },
    ]),
    /valid timestamps and text/,
  );
});
