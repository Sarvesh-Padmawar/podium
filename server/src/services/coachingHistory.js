import Attempt from '../models/Attempt.js';

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateScoreDelta(current, previous) {
  return {
    structure: round(current.structureScore.score - previous.structureScore.score),
    content: round(current.contentScore.score - previous.contentScore.score),
    delivery: round(current.deliveryScore.score - previous.deliveryScore.score),
  };
}

function formatDelta(deltas) {
  const format = (value) => {
    if (value > 0) return `+${value}`;
    return String(value);
  };
  return [
    `  structure: ${format(deltas.structure)}`,
    `  content: ${format(deltas.content)}`,
    `  delivery: ${format(deltas.delivery)}`,
  ].join('\n');
}

export function buildCoachingHistoryBlock(currentAttempt, attempts) {
  const sameTrack = attempts.filter((attempt) => attempt.track === currentAttempt.track);
  const currentScores = currentAttempt.scorecard;
  const previous = sameTrack[0];
  const firstAttempt = sameTrack.length === 0;

  const attemptLines = attempts.slice(0, 5).map((attempt) => {
    const scorecard = attempt.scorecard;
    const tags = attempt.scorecard?.mistakes?.map((mistake) => mistake.tag) || [];
    const uniqueTags = [...new Set(tags)].join(',') || 'none';
    const date = attempt.analyzedAt
      ? new Date(attempt.analyzedAt).toISOString().slice(0, 10)
      : 'unknown-date';
    const focus = attempt.scorecard?.focusForNext || attempt.scorecard?.nextAttemptFocus || 'none';
    return `  ${date} ${attempt.track} take=${attempt.takeNumber} structure=${scorecard.structureScore.score} content=${scorecard.contentScore.score} delivery=${scorecard.deliveryScore.score} tags=${uniqueTags} focus=${JSON.stringify(focus)}`;
  });

  const recurring = new Map();
  sameTrack.forEach((attempt) => {
    for (const mistake of attempt.scorecard?.mistakes || []) {
      recurring.set(mistake.tag, (recurring.get(mistake.tag) || 0) + 1);
    }
  });

  const lines = [
    'COACHING_HISTORY',
    `First attempt: ${firstAttempt}`,
    `Track scope: ${currentAttempt.track}`,
  ];

  if (attemptLines.length > 0) {
    lines.push('Last 5 analyzed attempts (same user):', ...attemptLines);
  } else {
    lines.push('Last 5 analyzed attempts (same user): none');
  }

  lines.push('CODE_COMPUTED_DELTAS');
  if (previous) {
    lines.push(
      'Current vs previous same-track attempt:',
      formatDelta(calculateScoreDelta(currentScores, previous.scorecard)),
    );
  } else {
    lines.push('Current vs previous same-track attempt: unavailable (first same-track attempt)');
  }

  if (sameTrack.length > 0) {
    const average = {
      structure: sameTrack.reduce((sum, attempt) => sum + attempt.scorecard.structureScore.score, 0) / sameTrack.length,
      content: sameTrack.reduce((sum, attempt) => sum + attempt.scorecard.contentScore.score, 0) / sameTrack.length,
      delivery: sameTrack.reduce((sum, attempt) => sum + attempt.scorecard.deliveryScore.score, 0) / sameTrack.length,
    };
    lines.push(
      'Current vs 5-attempt same-track average:',
      formatDelta({
        structure: round(currentScores.structureScore.score - average.structure),
        content: round(currentScores.contentScore.score - average.content),
        delivery: round(currentScores.deliveryScore.score - average.delivery),
      }),
    );
  } else {
    lines.push('Current vs 5-attempt same-track average: unavailable (no same-track history)');
  }

  lines.push('Recurring mistake tags in same-track history:');
  if (recurring.size === 0) {
    lines.push('  none');
  } else {
    for (const [tag, count] of recurring) {
      lines.push(`  ${tag}: ${count}`);
    }
  }

  const previousFocus = previous?.scorecard?.focusForNext
    || previous?.scorecard?.nextAttemptFocus
    || null;
  lines.push(
    'Previous focus:',
    `  ${previousFocus ? JSON.stringify(previousFocus) : 'none'}`,
  );

  return lines.join('\n');
}

export async function buildCoachingHistory({ userId, track, currentAttempt }) {
  const attempts = await Attempt.find({
    user: userId,
    status: 'analyzed',
    pendingDeletion: { $ne: true },
  })
    .sort({ analyzedAt: -1 })
    .limit(5)
    .lean();

  return buildCoachingHistoryBlock(
    { ...currentAttempt, track },
    attempts,
  );
}
