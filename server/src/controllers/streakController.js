import {
  buildCalendarDays,
} from '../utils/streak.js';
import { recomputeStreak } from '../services/streakService.js';

export async function getStreak(request, response, next) {
  try {
    const streak = await recomputeStreak(request.user._id);
    const practicedToday = streak.lastPracticeDate === streak.todayIst;
    const state = practicedToday
      ? 'lit'
      : streak.currentStreak > 0
        ? 'dim'
        : 'none';

    return response.status(200).json({
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      freezesHeld: streak.freezesHeld,
      freezeProgress: streak.freezeProgress,
      state,
      todayIst: streak.todayIst,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getStreakCalendar(request, response, next) {
  try {
    const streak = await recomputeStreak(request.user._id);
    const calendar = buildCalendarDays({
      attempts: streak.attempts,
      accountCreatedAt: request.user.createdAt,
      month: request.validated.query.month,
      todayIst: streak.todayIst,
      freezeDatesUsed: streak.freezeDatesUsed,
    });

    return response.status(200).json({
      month: request.validated.query.month,
      ...calendar,
    });
  } catch (error) {
    return next(error);
  }
}
