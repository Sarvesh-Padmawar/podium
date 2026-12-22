import test from 'node:test';
import assert from 'node:assert/strict';
import { extractGeminiUsage } from './geminiProvider.js';

test('extracts Interactions API usage fields', () => {
  assert.deepEqual(
    extractGeminiUsage({
      usage: {
        total_input_tokens: 120,
        total_output_tokens: 45,
      },
    }),
    {
      promptTokenCount: 120,
      outputTokenCount: 45,
      totalTokenCount: 165,
    },
  );
});

test('supports usageMetadata and preserves a provider-reported total', () => {
  assert.deepEqual(
    extractGeminiUsage({
      usageMetadata: {
        promptTokenCount: 80,
        candidatesTokenCount: 20,
        totalTokenCount: 105,
      },
    }),
    {
      promptTokenCount: 80,
      outputTokenCount: 20,
      totalTokenCount: 105,
    },
  );
});
