const wordPattern = /\b[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*\b/gu;
const fillerPatterns = {
  um: /\bum\b/gi,
  uh: /\buh\b/gi,
  like: /\blike\b/gi,
  'you know': /\byou\s+know\b/gi,
  basically: /\bbasically\b/gi,
  actually: /\bactually\b/gi,
  so: /\bso\b/gi,
};
const pauseThresholdSeconds = 0.5;

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function roundToOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

export function calculateSpeechMetrics(segments) {
  if (!Array.isArray(segments)) {
    throw new TypeError('Transcript segments must be an array.');
  }

  const orderedSegments = [...segments].sort(
    (left, right) => left.startSeconds - right.startSeconds,
  );
  const fillerBreakdown = Object.fromEntries(
    Object.keys(fillerPatterns).map((filler) => [filler, 0]),
  );
  let wordCount = 0;
  let activeSpeechSeconds = 0;
  let activeIntervalEnd = 0;
  const pauses = [];

  for (const segment of orderedSegments) {
    if (
      typeof segment.text !== 'string'
      || !Number.isFinite(segment.startSeconds)
      || !Number.isFinite(segment.endSeconds)
      || segment.startSeconds < 0
      || segment.endSeconds <= segment.startSeconds
    ) {
      throw new TypeError('Each transcript segment needs valid timestamps and text.');
    }

    wordCount += countMatches(segment.text, wordPattern);
    for (const [filler, pattern] of Object.entries(fillerPatterns)) {
      fillerBreakdown[filler] += countMatches(segment.text, pattern);
    }

    if (activeIntervalEnd === 0) {
      activeSpeechSeconds += segment.endSeconds - segment.startSeconds;
      activeIntervalEnd = segment.endSeconds;
      continue;
    }

    const gapSeconds = segment.startSeconds - activeIntervalEnd;
    if (gapSeconds >= pauseThresholdSeconds) {
      pauses.push({
        startSeconds: activeIntervalEnd,
        endSeconds: segment.startSeconds,
        durationSeconds: roundToOneDecimal(gapSeconds),
      });
    }

    if (segment.endSeconds > activeIntervalEnd) {
      activeSpeechSeconds += Math.max(0, segment.endSeconds - Math.max(segment.startSeconds, activeIntervalEnd));
      activeIntervalEnd = segment.endSeconds;
    }
  }

  const fillerWordCount = Object.values(fillerBreakdown)
    .reduce((total, count) => total + count, 0);
  const totalPauseDurationSec = roundToOneDecimal(
    pauses.reduce((total, pause) => total + pause.durationSeconds, 0),
  );
  const speakingTimeSec = roundToOneDecimal(activeSpeechSeconds);

  return {
    wordCount,
    speakingTimeSec,
    wpm: speakingTimeSec > 0
      ? roundToOneDecimal(wordCount / (speakingTimeSec / 60))
      : 0,
    fillerWordCount,
    fillerBreakdown,
    pauseCount: pauses.length,
    totalPauseDurationSec,
    pauses,
  };
}
