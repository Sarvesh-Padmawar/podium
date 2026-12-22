import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createScorecardSchema,
  getSchemaJson,
  getTranscriptResponseSchema,
  transcriptSchema,
} from './schemas.js';

test('validates transcript segment timing and scorecard output shape', () => {
  const transcript = transcriptSchema.safeParse({
    segments: [{ startSeconds: 0, endSeconds: 1, text: 'Hello there.' }],
  });
  const scorecard = createScorecardSchema(1).safeParse({
    structureScore: { score: 8, feedback: 'Clear opening.' },
    contentScore: { score: 7, feedback: 'Relevant points.' },
    deliveryScore: { score: 8, feedback: 'Steady pace.' },
    bodyLanguageNotes: ['Looked toward the camera.'],
    researchNotesUsed: [{ noteIndex: 0, explanation: 'Used as evidence.' }],
    mistakes: [
      { timestampSeconds: 1, tag: 'filler_words', explanation: 'Used a filler.', improvedRewrite: 'Name the outcome.' },
      { timestampSeconds: 2, tag: 'rambling', explanation: 'Repeated a point.', improvedRewrite: 'Use a shorter transition.' },
      { timestampSeconds: 3, tag: 'unclear_structure', explanation: 'The order was unclear.', improvedRewrite: 'Summarize once.' },
    ],
    nextAttemptFocus: 'Support one claim with an example.',
    previousFocusFollowed: null,
    improvements: ['Add a concrete example.'],
    regressions: [],
    recurringIssues: ['filler_words'],
    focusForNext: 'Support one claim with an example.',
  });

  assert.equal(transcript.success, true);
  assert.equal(scorecard.success, true);
});

test('rejects invalid score ranges, note indexes, and mistake counts', () => {
  const scorecard = createScorecardSchema(1).safeParse({
    structureScore: { score: 11, feedback: 'Too high.' },
    contentScore: { score: 7, feedback: 'Relevant points.' },
    deliveryScore: { score: 8, feedback: 'Steady pace.' },
    bodyLanguageNotes: [],
    researchNotesUsed: [{ noteIndex: 1, explanation: 'Invalid note.' }],
    improvements: ['Add a concrete example.'],
    mistakes: [],
    nextAttemptFocus: 'Support one claim with an example.',
    previousFocusFollowed: null,
    regressions: [],
    recurringIssues: [],
    focusForNext: 'Support one claim with an example.',
  });

  assert.equal(scorecard.success, false);
});

test('prepares Gemini-compatible JSON schemas without large transcript array bounds', () => {
  const transcriptJsonSchema = getTranscriptResponseSchema();
  const scorecardJsonSchema = getSchemaJson(createScorecardSchema(4));

  assert.equal(transcriptJsonSchema.$schema, undefined);
  assert.equal(transcriptJsonSchema.properties.segments.maxItems, undefined);
  assert.equal(scorecardJsonSchema.$schema, undefined);
});
