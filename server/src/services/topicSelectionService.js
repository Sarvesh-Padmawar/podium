function getTopicId(topic) {
  return String(topic._id ?? topic.id);
}

export function selectShuffleTopic({
  topics,
  spokenTopics,
  excludeIds = [],
  random = Math.random,
}) {
  const excludedIds = new Set(excludeIds.map(String));
  const spokenByTopicId = new Map(
    spokenTopics.map(({ topicId, _id, lastSpokenAt }) => [
      String(topicId ?? _id),
      lastSpokenAt,
    ]),
  );
  const unspokenTopics = topics.filter((topic) => {
    const topicId = getTopicId(topic);
    return !spokenByTopicId.has(topicId) && !excludedIds.has(topicId);
  });

  if (unspokenTopics.length > 0) {
    const index = Math.min(
      Math.floor(random() * unspokenTopics.length),
      unspokenTopics.length - 1,
    );
    return { topic: unspokenTopics[index], exhausted: false };
  }

  const allTopicsSpoken = topics.length > 0
    && topics.every((topic) => spokenByTopicId.has(getTopicId(topic)));
  if (!allTopicsSpoken) {
    return null;
  }

  const leastRecentlySpokenTopic = topics
    .filter((topic) => !excludedIds.has(getTopicId(topic)))
    .sort((left, right) => {
      const leftTime = new Date(spokenByTopicId.get(getTopicId(left))).getTime();
      const rightTime = new Date(spokenByTopicId.get(getTopicId(right))).getTime();
      return leftTime - rightTime || getTopicId(left).localeCompare(getTopicId(right));
    })[0];

  return leastRecentlySpokenTopic
    ? { topic: leastRecentlySpokenTopic, exhausted: true }
    : null;
}
