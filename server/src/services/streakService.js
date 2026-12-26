import Attempt from '../models/Attempt.js';
import StreakState from '../models/StreakState.js';
import { getIstDateString } from '../utils/istDate.js';
import { computeStreak } from '../utils/streak.js';

async function saveStreakState(userId, state) {
  const filter = { user: userId };
  const update = { $set: state };
  const options = {
    upsert: true,
    returnDocument: 'after',
    setDefaultsOnInsert: true,
  };

  try {
    return await StreakState.findOneAndUpdate(filter, update, options);
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    return StreakState.findOneAndUpdate(filter, update, {
      ...options,
      upsert: false,
    });
  }
}

export async function recomputeStreak(userId, now = new Date()) {
  const todayIst = getIstDateString(now);
  const attempts = await Attempt.find({
    user: userId,
    pendingDeletion: { $ne: true },
    speakingDurationSec: { $gte: 30 },
  })
    .select('istDate speakingDurationSec')
    .lean();
  const computedState = computeStreak({ attempts, todayIst });

  await saveStreakState(userId, computedState);
  return { ...computedState, todayIst, attempts };
}
