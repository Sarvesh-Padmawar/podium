import { getIstDateString } from './istDate.js';

const PRACTICE_MIN_DURATION_SEC = 30;
const FREEZE_EARN_INTERVAL = 5;
const MAX_FREEZES_HELD = 2;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return date.toISOString().slice(0, 10) === value;
}

function getNextDate(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function getDaysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

export function getPracticeDates(attempts) {
  const practiceDates = new Set();

  for (const attempt of attempts) {
    if (
      !Number.isFinite(attempt.speakingDurationSec)
      || attempt.speakingDurationSec < PRACTICE_MIN_DURATION_SEC
    ) {
      continue;
    }
    if (!isValidDateString(attempt.istDate)) {
      throw new Error('A qualifying attempt has an invalid IST date.');
    }

    practiceDates.add(attempt.istDate);
  }

  return [...practiceDates].sort();
}

export function computeStreak({ attempts, todayIst }) {
  if (!isValidDateString(todayIst)) {
    throw new Error('The current IST date is invalid.');
  }

  const practiceDates = getPracticeDates(attempts)
    .filter((date) => date <= todayIst);
  const practiceDateSet = new Set(practiceDates);

  let currentStreak = 0;
  let longestStreak = 0;
  let freezesHeld = 0;
  let freezeProgress = 0;
  let lastPracticeDate = null;
  const freezeDatesUsed = [];

  if (practiceDates.length > 0) {
    for (
      let date = practiceDates[0];
      date <= todayIst;
      date = getNextDate(date)
    ) {
      if (practiceDateSet.has(date)) {
        currentStreak += 1;
        longestStreak = Math.max(longestStreak, currentStreak);
        lastPracticeDate = date;
        freezeProgress += 1;

        if (freezeProgress === FREEZE_EARN_INTERVAL) {
          freezeProgress = 0;
          freezesHeld = Math.min(MAX_FREEZES_HELD, freezesHeld + 1);
        }
      } else if (date < todayIst && freezesHeld > 0) {
        freezesHeld -= 1;
        freezeDatesUsed.push(date);
      } else if (date < todayIst) {
        currentStreak = 0;
        freezeProgress = 0;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastPracticeDate,
    freezesHeld,
    freezeDatesUsed,
    freezeProgress,
  };
}

export function buildCalendarDays({
  attempts,
  accountCreatedAt,
  month,
  todayIst,
  freezeDatesUsed,
}) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error('The calendar month is invalid.');
  }

  const accountCreatedIst = getIstDateString(accountCreatedAt);
  const practiceDateSet = new Set(getPracticeDates(attempts));
  const freezeDateSet = new Set(freezeDatesUsed);
  const daysInMonth = getDaysInMonth(month);
  const days = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    let status;

    if (date > todayIst) {
      status = 'future';
    } else if (date < accountCreatedIst) {
      status = 'none';
    } else if (practiceDateSet.has(date)) {
      status = 'practiced';
    } else if (freezeDateSet.has(date)) {
      status = 'freeze';
    } else {
      status = 'missed';
    }

    days.push({ date, status });
  }

  return {
    days,
    daysPracticedThisMonth: days.filter(({ status }) => status === 'practiced').length,
  };
}
