import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { getIstDateString } from './istDate.js';

test('23:59 IST is the start of a different UTC date', () => {
  const utcAt2359Ist = Date.parse('2026-12-20T18:29:00.000Z');

  mock.method(Date, 'now', () => utcAt2359Ist);
  assert.equal(getIstDateString(), '2026-12-20');
  mock.restoreAll();
});

test('00:01 IST belongs to the next IST calendar day', () => {
  const utcAt0001Ist = Date.parse('2026-12-20T18:31:00.000Z');

  mock.method(Date, 'now', () => utcAt0001Ist);
  assert.equal(getIstDateString(), '2026-12-21');
  mock.restoreAll();
});
