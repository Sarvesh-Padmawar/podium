const limit = 3;
const windowMs = 15 * 60 * 1000;
const userRequests = new Map();

export function consumeAnalysisRateLimit(userId) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const recentRequests = (userRequests.get(userId) || [])
    .filter((timestamp) => timestamp > windowStart);

  if (recentRequests.length >= limit) {
    return Math.ceil(
      (recentRequests[0] + windowMs - now) / 1000,
    );
  }

  recentRequests.push(now);
  userRequests.set(userId, recentRequests);
  return 0;
}
