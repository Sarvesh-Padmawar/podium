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
    improvements: ['Add a concrete example.'],
    mistakes: [
      { timestampSeconds: 1, mistake: 'Vague claim.', improvedRewrite: 'Name the outcome.' },
      { timestampSeconds: 2, mistake: 'Long pause.', improvedRewrite: 'Use a shorter transition.' },
      { timestampSeconds: 3, mistake: 'Repeated point.', improvedRewrite: 'Summarize once.' },
    ],
    nextAttemptFocus: 'Support one claim with an example.',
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
