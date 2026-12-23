import test from 'node:test';
import assert from 'node:assert/strict';
import { selectShuffleTopic } from './topicSelectionService.js';

const topics = [
  { _id: 'topic-a', text: 'Topic A' },
  { _id: 'topic-b', text: 'Topic B' },
  { _id: 'topic-c', text: 'Topic C' },
];

test('shuffle excludes topics the user has spoken on', () => {
  const selection = selectShuffleTopic({
    topics,
    spokenTopics: [{ topicId: 'topic-a', lastSpokenAt: new Date('2026-01-01') }],
    random: () => 0,
  });

  assert.equal(selection.topic._id, 'topic-b');
  assert.equal(selection.exhausted, false);
});

test('shuffle excludes topics skipped in the current session', () => {
  const selection = selectShuffleTopic({
    topics,
    spokenTopics: [],
    excludeIds: ['topic-a'],
    random: () => 0,
  });

  assert.equal(selection.topic._id, 'topic-b');
  assert.equal(selection.exhausted, false);
});

test('when all active topics were spoken, selects the least recently spoken topic', () => {
  const selection = selectShuffleTopic({
    topics,
    spokenTopics: [
      { topicId: 'topic-a', lastSpokenAt: new Date('2026-01-02') },
      { topicId: 'topic-b', lastSpokenAt: new Date('2026-01-01') },
      { topicId: 'topic-c', lastSpokenAt: new Date('2026-01-03') },
    ],
  });

  assert.equal(selection.topic._id, 'topic-b');
  assert.equal(selection.exhausted, true);
});
