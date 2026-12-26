import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import Card from '../components/Card.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Spinner from '../components/Spinner.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const weekdayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || 'Unable to load streak data.');
  }

  return payload;
}

function shiftMonth(month, amount) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + amount, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(month) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

function formatState(state) {
  if (state === 'lit') return 'Practiced today';
  if (state === 'dim') return 'Streak alive';
  return 'No active streak';
}

export default function Streak() {
  const { token } = useAuth();
  const [streak, setStreak] = useState(null);
  const [calendar, setCalendar] = useState(null);
  const [month, setMonth] = useState('');
  const [loadingStreak, setLoadingStreak] = useState(true);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadStreak() {
      setLoadingStreak(true);
      setError('');
      try {
        const result = await getJson(`${apiBaseUrl}/api/v1/streak`, token);
        if (!active) return;
        setStreak(result);
        setMonth(result.todayIst.slice(0, 7));
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoadingStreak(false);
      }
    }

    loadStreak();
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!month) return undefined;

    let active = true;

    async function loadCalendar() {
      setLoadingCalendar(true);
      setError('');
      setCalendar(null);
      try {
        const result = await getJson(
          `${apiBaseUrl}/api/v1/streak/calendar?month=${encodeURIComponent(month)}`,
          token,
        );
        if (active) setCalendar(result);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoadingCalendar(false);
      }
    }

    loadCalendar();
    return () => {
      active = false;
    };
  }, [month, token]);

  const monthLabel = month ? formatMonth(month) : '';
  const firstWeekday = month
    ? (new Date(`${month}-01T00:00:00.000Z`).getUTCDay() + 6) % 7
    : 0;
  const calendarCells = calendar
    ? [
      ...Array(firstWeekday).fill(null),
      ...calendar.days,
    ]
    : [];

  return (
    <main className="mx-auto w-full max-w-[760px]">
      <PageHeader
        eyebrow="Consistency"
        title="Your practice streak"
        description="Practice days count when a submitted recording is at least 30 seconds. A freeze covers one missed day."
      />

      {error && <Alert className="mt-6" title="Streak data unavailable">{error}</Alert>}

      <Card className="mt-6 p-5 sm:p-7">
        {loadingStreak ? (
          <Spinner label="Loading streak" />
        ) : streak ? (
          <>
            <div className="grid gap-5 border-b border-rule pb-5 sm:grid-cols-3">
              <div>
                <p className="section-label">Current streak</p>
                <p className="mt-2 font-display text-5xl font-bold tabular-nums text-ink">
                  {streak.currentStreak}
                </p>
                <p className="mt-1 text-sm text-muted">{formatState(streak.state)}</p>
              </div>
              <div>
                <p className="section-label">Longest streak</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">
                  {streak.longestStreak}
                </p>
              </div>
              <div>
                <p className="section-label">Freezes held</p>
                <p className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">
                  {streak.freezesHeld}/2
                </p>
                <p className="mt-1 text-sm text-muted">
                  {streak.freezesHeld === 2
                    ? 'Freeze limit reached'
                    : `${streak.freezeProgress}/5 practice days toward the next freeze`}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">{monthLabel}</h2>
              <p className="section-label">
                {calendar ? `${calendar.daysPracticedThisMonth} practice days` : 'This month'}
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                className="min-h-11 rounded-md px-3 text-sm font-semibold text-accent hover:bg-paper-deep disabled:opacity-40"
                disabled={!month}
                onClick={() => setMonth((currentMonth) => shiftMonth(currentMonth, -1))}
                type="button"
              >
                Previous month
              </button>
              <button
                className="min-h-11 rounded-md px-3 text-sm font-semibold text-accent hover:bg-paper-deep"
                disabled={!month || month >= streak.todayIst.slice(0, 7)}
                onClick={() => setMonth((currentMonth) => shiftMonth(currentMonth, 1))}
                type="button"
              >
                Next month
              </button>
            </div>

            {loadingCalendar ? (
              <div className="py-5"><Spinner label="Loading calendar" /></div>
            ) : calendar ? (
              <>
                <div
                  className="mt-2 grid grid-cols-7 gap-2"
                  role="grid"
                  aria-label={`${monthLabel} practice calendar`}
                >
                  {weekdayLabels.map((label, index) => (
                    <div
                      className="py-2 text-center text-sm font-semibold text-muted"
                      key={`${label}-${index}`}
                      role="columnheader"
                    >
                      {label}
                    </div>
                  ))}
                  {calendarCells.map((day, index) => {
                    if (!day) {
                      return <div aria-hidden="true" className="min-h-[38px]" key={`blank-${index}`} />;
                    }

                    const isToday = day.date === streak.todayIst;
                    const dayNumber = Number(day.date.slice(-2));
                    const toneClass = {
                      practiced: 'border-success bg-success/10 text-success',
                      freeze: 'border-warning bg-warning/10 text-warning',
                      missed: 'border-rule bg-paper-deep text-muted',
                      future: 'border-rule text-muted opacity-40',
                      none: 'border-dashed border-rule text-muted/50',
                    }[day.status];

                    return (
                      <div
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={`${monthLabel.split(' ')[0]} ${dayNumber}: ${day.status}${isToday ? ', today' : ''}`}
                        className={`calendar-day ${toneClass} ${isToday ? 'ring-2 ring-accent ring-offset-1' : ''}`}
                        key={day.date}
                        role="gridcell"
                        title={day.status}
                      >
                        {dayNumber}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted" aria-label="Calendar legend">
                  {[
                    ['practiced', 'Practiced'],
                    ['freeze', 'Freeze used'],
                    ['missed', 'Missed'],
                    ['future', 'Future'],
                    ['none', 'Before signup'],
                  ].map(([status, label]) => (
                    <span className="flex items-center gap-2" key={status}>
                      <span className={`h-3 w-3 rounded-sm border ${{
                        practiced: 'border-success bg-success/10',
                        freeze: 'border-warning bg-warning/10',
                        missed: 'border-rule bg-paper-deep',
                        future: 'border-rule opacity-40',
                        none: 'border-dashed border-rule',
                      }[status]}`} aria-hidden="true" />
                      {label}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-5 text-sm text-muted">Calendar data has not loaded.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">Streak data has not loaded.</p>
        )}
      </Card>
    </main>
  );
}
