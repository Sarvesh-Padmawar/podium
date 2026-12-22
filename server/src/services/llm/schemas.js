import { z } from 'zod';

const transcriptSegmentSchema = z.object({
  startSeconds: z.number().finite().min(0),
  endSeconds: z.number().finite().min(0),
  text: z.string().trim().min(1).max(1000),
}).strict().refine(
  (segment) => segment.endSeconds > segment.startSeconds,
  { message: 'endSeconds must be later than startSeconds' },
);

export const transcriptSchema = z.object({
  segments: z.array(transcriptSegmentSchema).max(2000),
}).strict();

export function createScorecardSchema(noteCount) {
  return z.object({
    structureScore: z.object({
      score: z.number().int().min(1).max(10),
      feedback: z.string().trim().min(1).max(500),
    }).strict(),
    contentScore: z.object({
      score: z.number().int().min(1).max(10),
      feedback: z.string().trim().min(1).max(500),
    }).strict(),
    deliveryScore: z.object({
      score: z.number().int().min(1).max(10),
      feedback: z.string().trim().min(1).max(500),
    }).strict(),
    bodyLanguageNotes: z.array(z.string().trim().min(1).max(300)).max(5),
    researchNotesUsed: z.array(z.object({
      noteIndex: z.number().int().min(0).max(Math.max(noteCount - 1, 0)),
      explanation: z.string().trim().min(1).max(300),
    }).strict()).max(noteCount),
    improvements: z.array(z.string().trim().min(1).max(300)).min(1).max(5),
    mistakes: z.array(z.object({
      timestampSeconds: z.number().finite().min(0).max(3600),
      mistake: z.string().trim().min(1).max(300),
      improvedRewrite: z.string().trim().min(1).max(500),
    }).strict()).length(3),
    nextAttemptFocus: z.string().trim().min(1).max(300),
  }).strict();
}

export function getSchemaJson(schema) {
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema;
  return jsonSchema;
}

export function getTranscriptResponseSchema() {
  const jsonSchema = getSchemaJson(transcriptSchema);
  delete jsonSchema.properties.segments.maxItems;
  return jsonSchema;
}
