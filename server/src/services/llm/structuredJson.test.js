import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { generateValidatedJson } from './structuredJson.js';

const responseSchema = z.object({
  result: z.string().min(1),
}).strict();

test('retries once with validation feedback and returns valid JSON', async () => {
  const prompts = [];
  const responses = ['{"unexpected":true}', '{"result":"ready"}'];
  const result = await generateValidatedJson({
    prompt: 'Return the result.',
    schema: responseSchema,
    callModel: async ({ prompt }) => {
      prompts.push(prompt);
      return responses.shift();
    },
  });

  assert.deepEqual(result, { result: 'ready' });
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /did not pass validation/);
  assert.match(prompts[1], /result/);
});

test('fails clearly after the second invalid response', async () => {
  let callCount = 0;

  await assert.rejects(
    generateValidatedJson({
      prompt: 'Return the result.',
      schema: responseSchema,
      callModel: async () => {
        callCount += 1;
        return '{bad json';
      },
    }),
    /Gemini returned invalid JSON twice: invalid JSON/,
  );
  assert.equal(callCount, 2);
});
