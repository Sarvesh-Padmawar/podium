import Attempt from '../models/Attempt.js';
import CoachingProfile from '../models/CoachingProfile.js';

function calculateAverage(attempts, scoreField) {
  if (attempts.length === 0) {
    return 0;
  }

  return attempts.reduce((sum, attempt) => (
    sum + attempt.scorecard[scoreField].score
  ), 0) / attempts.length;
}

function getStrengths(scorecard) {
  const strengths = [];
  if (scorecard.structureScore.score >= 8) strengths.push('structure');
  if (scorecard.contentScore.score >= 8) strengths.push('content');
  if (scorecard.deliveryScore.score >= 8) strengths.push('delivery');
  return strengths;
}

export async function recomputeCoachingProfile(userId) {
  const attempts = await Attempt.find({
    user: userId,
    status: 'analyzed',
    pendingDeletion: { $ne: true },
  })
    .sort({ analyzedAt: 1, _id: 1 })
    .lean();

  if (attempts.length === 0) {
    await CoachingProfile.deleteOne({ user: userId });
    return null;
  }

  const tagCounts = {};
  let strengths = [];
  for (const attempt of attempts) {
    for (const mistake of attempt.scorecard.mistakes || []) {
      tagCounts[mistake.tag] = (tagCounts[mistake.tag] || 0) + 1;
    }
    strengths = [...new Set([
      ...strengths,
      ...getStrengths(attempt.scorecard),
    ])].slice(-5);
  }

  const latestAttempt = attempts[attempts.length - 1];
  const recentAttempts = attempts
    .filter((attempt) => attempt.track === latestAttempt.track)
    .slice(-5);

  return CoachingProfile.findOneAndUpdate(
    { user: userId },
    {
      $set: {
        tagCounts,
        lastFocus: latestAttempt.scorecard.focusForNext
          || latestAttempt.scorecard.nextAttemptFocus,
        strengths,
        rollingAverages: {
          structure: calculateAverage(recentAttempts, 'structureScore'),
          content: calculateAverage(recentAttempts, 'contentScore'),
          delivery: calculateAverage(recentAttempts, 'deliveryScore'),
          sampleCount: recentAttempts.length,
        },
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
}
