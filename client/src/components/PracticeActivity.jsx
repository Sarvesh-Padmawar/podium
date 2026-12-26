import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import AnimatedFlame from './AnimatedFlame.jsx';
import AnimatedIceCube from './AnimatedIceCube.jsx';
import AnimatedNumber from './AnimatedNumber.jsx';
import Alert from './Alert.jsx';
import Spinner from './Spinner.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const observedActivity = new Map();

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || 'Unable to load practice activity.');
  }

  return payload;
}

function shiftMonth(month, amount) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + amount, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(month) {
  if (!month) return '';
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

function PracticeCalendar({
  month,
  calendar,
  today,
  loading,
  error,
  direction,
  onChangeMonth,
  headingId,
}) {
  const reduceMotion = useReducedMotion();
  const firstWeekday = month
    ? (new Date(`${month}-01T00:00:00.000Z`).getUTCDay() + 6) % 7
    : 0;
  const cells = calendar
    ? [
      ...Array(firstWeekday).fill(null),
      ...calendar.days,
      ...Array(Math.max(0, 42 - firstWeekday - calendar.days.length)).fill(null),
    ]
    : Array(42).fill(null);
  const monthLabel = getMonthLabel(month);
  const dayNumber = (day) => Number(day.date.slice(-2));

  return (
    <section className="practice-calendar mt-4 lg:mt-[clamp(0.85rem,1.7vh,1.15rem)]" aria-labelledby={headingId}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[clamp(1.125rem,2vh,1.35rem)] font-medium tracking-[-0.025em] text-ink" id={headingId}>
            {monthLabel}
          </h3>
          <p className="mt-1 text-xs text-muted" aria-live="polite">
            {calendar ? `${calendar.daysPracticedThisMonth} practice days` : 'Your practice days'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            aria-label="Previous month"
            className="inline-grid h-10 w-10 place-items-center rounded-sm text-lg text-muted transition-colors hover:bg-paper-deep hover:text-ink disabled:opacity-40"
            disabled={!month || loading}
            onClick={() => onChangeMonth(-1)}
            type="button"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            aria-label="Next month"
            className="inline-grid h-10 w-10 place-items-center rounded-sm text-lg text-muted transition-colors hover:bg-paper-deep hover:text-ink disabled:opacity-40"
            disabled={!month || loading || month >= today.slice(0, 7)}
            onClick={() => onChangeMonth(1)}
            type="button"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-7" aria-hidden="true">
        {weekdays.map((weekday, index) => (
          <span className="grid h-7 place-items-center text-[10px] font-semibold uppercase tracking-[0.1em] text-muted" key={`${weekday}-${index}`}>
            {weekday}
          </span>
        ))}
      </div>

      <div className="relative dashboard-calendar-grid min-h-[212px]">
        <AnimatePresence initial={false} mode="wait">
          {loading ? (
            <motion.div
              animate={{ opacity: 1 }}
              className="dashboard-calendar-grid grid grid-cols-7 gap-1"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key={`loading-${month}`}
              role="status"
              aria-label="Loading calendar"
            >
              {cells.map((_, index) => (
                <span className="calendar-day bg-paper-deep/50" key={`loading-day-${index}`} />
              ))}
            </motion.div>
          ) : calendar ? (
            <motion.div
              animate={{ opacity: 1, x: 0 }}
              className="dashboard-calendar-grid grid grid-cols-7 gap-1"
              exit={{ opacity: 0, x: reduceMotion ? 0 : direction * -12 }}
              initial={{ opacity: 0, x: reduceMotion ? 0 : direction * 12 }}
              key={month}
              role="grid"
              aria-label={`${monthLabel} practice calendar`}
            >
              {cells.map((day, index) => {
                if (!day) {
                  return <span aria-hidden="true" className="calendar-day" key={`blank-${index}`} />;
                }

                const current = day.date === today;
                const statusText = day.status === 'practiced' ? 'practiced' : day.status;
                return (
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    className="calendar-day practice-calendar-day cursor-default"
                    data-status={day.status}
                    initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.94 }}
                    key={day.date}
                    transition={{ delay: reduceMotion ? 0 : index * 0.012, duration: 0.2, ease: 'easeOut' }}
                    aria-current={current ? 'date' : undefined}
                    aria-label={`${monthLabel.split(' ')[0]} ${dayNumber(day)}: ${statusText}${current ? ', today' : ''}`}
                    role="gridcell"
                    title={`${monthLabel.split(' ')[0]} ${dayNumber(day)} — ${statusText}${current ? ', today' : ''}`}
                  >
                    {dayNumber(day)}
                  </motion.span>
                );
              })}
            </motion.div>
          ) : error ? (
            <div className="grid dashboard-calendar-grid min-h-[212px] place-items-center border-y border-rule px-3" role="alert">
              <p className="text-center text-sm leading-6 text-muted">{error}</p>
            </div>
          ) : (
            <div className="grid dashboard-calendar-grid min-h-[212px] place-items-center border-y border-rule" role="status">
              <Spinner label="Loading calendar" />
            </div>
          )}
        </AnimatePresence>
      </div>

      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted" aria-label="Calendar legend">
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-success/25" aria-hidden="true" /> Practiced
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-paper-deep" aria-hidden="true" /> Missed
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-warning bg-warning/30" aria-hidden="true" /> Freeze used
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-accent bg-marker" aria-hidden="true" /> Today
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-rule" aria-hidden="true" /> Upcoming
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-rule" aria-hidden="true" /> Before signup
        </li>
      </ul>
    </section>
  );
}

function PracticeActivityDetails({
  streak,
  streakCountStart,
  streakCelebrationKey,
  freezeTransition,
  calendar,
  month,
  direction,
  loadingStreak,
  loadingCalendar,
  error,
  calendarError,
  onChangeMonth,
  headingId,
  animateStreakNumber = true,
}) {
  return (
    <>
      {error && <Alert className="mb-5" title="Practice activity unavailable">{error}</Alert>}

      <section aria-labelledby={headingId}>
        <p className="section-label">Your practice</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-display text-[clamp(1.35rem,2.4vh,1.8rem)] font-medium leading-tight tracking-[-0.03em] text-ink" id={headingId}>
              Current streak
            </h2>
            <AnimatedFlame
              celebrationKey={streakCelebrationKey}
              streak={streak?.currentStreak ?? 0}
            />
          </div>
          {streak && (
            <p className="mb-0.5 shrink-0 font-display text-[clamp(2.5rem,5.4vh,3.25rem)] leading-none tabular-nums text-accent" aria-label={`${streak.currentStreak} day streak`}>
              {animateStreakNumber ? (
                <AnimatedNumber
                  fromValue={streakCountStart}
                  value={streak.currentStreak}
                  className="tabular-nums"
                />
              ) : streak.currentStreak}
            </p>
          )}
        </div>

        {loadingStreak ? (
          <div className="mt-4"><Spinner label="Loading current streak" /></div>
        ) : streak ? (
          <>
            <p className="mt-1 max-w-sm text-sm leading-5 text-muted">
              {streak.state === 'lit'
                ? 'A good habit, kept today. Come back tomorrow to keep it going.'
                : streak.currentStreak > 0
                  ? 'One small practice today keeps your momentum alive.'
                  : 'A little practice today is how a strong streak begins.'}
            </p>

            <div className="mt-3 border-y border-rule py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <AnimatedIceCube
                    eventKey={freezeTransition.key}
                    eventType={freezeTransition.type}
                    freezesHeld={streak.freezesHeld}
                  />
                  <div className="min-w-0">
                    <h3 className="section-label text-ink">Streak protection</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {streak.freezesHeld === 2 ? 'Both freeze slots are ready' : 'Earn your next freeze'}
                    </p>
                  </div>
                </div>
                <p
                  aria-label={`${streak.freezesHeld} of 2 freezes held`}
                  className="shrink-0 text-lg font-semibold tabular-nums text-ink"
                >
                  {streak.freezesHeld} <span className="font-normal text-muted">/ 2</span>
                </p>
              </div>
              <div
                aria-label={`${streak.freezeProgress} of 5 practice days toward a streak freeze`}
                aria-valuemax={5}
                aria-valuemin={0}
                aria-valuenow={streak.freezeProgress}
                className="mt-2 grid grid-cols-5 gap-1"
                role="progressbar"
              >
                {[0, 1, 2, 3, 4].map((segment) => (
                  <span
                    aria-hidden="true"
                    className={`h-[6px] rounded-[2px] transition-colors duration-300 ${
                      segment < streak.freezeProgress ? 'bg-ice-progress' : 'bg-paper-deep'
                    }`}
                    key={segment}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs leading-4 text-muted">
                {streak.freezesHeld === 2
                  ? 'You have both protection days ready.'
                  : `${Math.max(0, 5 - streak.freezeProgress)} more practice ${5 - streak.freezeProgress === 1 ? 'day' : 'days'} to earn a streak freeze.`}
              </p>
            </div>
          </>
        ) : (
          !error && <p className="mt-2 text-sm text-muted">Streak data has not loaded.</p>
        )}
      </section>

      {streak && (
        <PracticeCalendar
          calendar={calendar}
          error={calendarError}
          direction={direction}
          loading={loadingCalendar}
          month={month}
          onChangeMonth={onChangeMonth}
          today={streak.todayIst}
          headingId={`${headingId}-calendar`}
        />
      )}
    </>
  );
}

export default function PracticeActivity() {
  const { token, user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [streak, setStreak] = useState(null);
  const [streakCountStart, setStreakCountStart] = useState(0);
  const [streakCelebrationKey, setStreakCelebrationKey] = useState(0);
  const [freezeTransition, setFreezeTransition] = useState({ type: null, key: 0 });
  const [calendar, setCalendar] = useState(null);
  const [month, setMonth] = useState('');
  const [direction, setDirection] = useState(1);
  const [loadingStreak, setLoadingStreak] = useState(true);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [error, setError] = useState('');
  const [calendarError, setCalendarError] = useState('');
  const [mobileCardOpen, setMobileCardOpen] = useState(false);
  const [navbarRoot, setNavbarRoot] = useState(null);
  const streakButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const cardRef = useRef(null);
  const mobileNumberHasAnimated = useRef(false);

  useEffect(() => {
    setNavbarRoot(document.getElementById('mobile-streak-root'));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadStreak() {
      setLoadingStreak(true);
      try {
        const result = await getJson(`${apiBaseUrl}/api/v1/streak`, token);
        if (!active) return;
        const accountKey = user?.handle || 'signed-in-user';
        const previousActivity = observedActivity.get(accountKey);
        setStreakCountStart(previousActivity?.currentStreak ?? 0);
        if (previousActivity && result.currentStreak > previousActivity.currentStreak) {
          setStreakCelebrationKey((key) => key + 1);
        }
        if (previousActivity && result.freezesHeld !== previousActivity.freezesHeld) {
          setFreezeTransition((current) => ({
            type: result.freezesHeld > previousActivity.freezesHeld ? 'earned' : 'consumed',
            key: current.key + 1,
          }));
        } else {
          setFreezeTransition((current) => ({ ...current, type: null }));
        }
        observedActivity.set(accountKey, {
          currentStreak: result.currentStreak,
          freezesHeld: result.freezesHeld,
        });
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
  }, [token, user?.handle]);

  useEffect(() => {
    if (!month) return undefined;

    let active = true;
    async function loadCalendar() {
      setLoadingCalendar(true);
      setCalendar(null);
      setCalendarError('');
      try {
        const result = await getJson(
          `${apiBaseUrl}/api/v1/streak/calendar?month=${encodeURIComponent(month)}`,
          token,
        );
        if (active) setCalendar(result);
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
          setCalendarError(requestError.message);
        }
      } finally {
        if (active) setLoadingCalendar(false);
      }
    }

    loadCalendar();
    return () => {
      active = false;
    };
  }, [month, token]);

  function changeMonth(amount) {
    setDirection(amount);
    setMonth((currentMonth) => shiftMonth(currentMonth, amount));
  }

  useEffect(() => {
    if (!mobileCardOpen) return undefined;

    mobileNumberHasAnimated.current = true;
    closeButtonRef.current?.focus();
    function closeOnOutsidePointer(event) {
      if (
        !cardRef.current?.contains(event.target)
        && !streakButtonRef.current?.contains(event.target)
      ) {
        setMobileCardOpen(false);
      }
    }
    function manageCardKeyboard(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileCardOpen(false);
        streakButtonRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = [...(cardRef.current?.querySelectorAll(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ) || [])];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', manageCardKeyboard);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', manageCardKeyboard);
    };
  }, [mobileCardOpen]);

  const activityDetails = {
    streak,
    streakCountStart,
    streakCelebrationKey,
    freezeTransition,
    calendar,
    month,
    direction,
    loadingStreak,
    loadingCalendar,
    error,
    calendarError,
    onChangeMonth: changeMonth,
  };

  return (
    <>
      <aside className="dashboard-activity min-h-0 min-w-0 border-t border-rule pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-1 lg:pl-8" aria-label="Practice activity">
        <PracticeActivityDetails {...activityDetails} headingId="streak-heading" />
      </aside>

      {navbarRoot && createPortal(
        <button
          aria-controls="mobile-streak-card"
          aria-expanded={mobileCardOpen}
          aria-label={streak ? `${streak.currentStreak} day practice streak. Show streak details` : 'Show practice streak details'}
          className="mobile-streak-trigger"
          onClick={() => setMobileCardOpen((open) => !open)}
          ref={streakButtonRef}
          type="button"
        >
          <AnimatedFlame
            className="!h-5 !w-5"
            celebrationKey={streakCelebrationKey}
            streak={streak?.currentStreak ?? 0}
          />
          <span className="tabular-nums">{streak ? streak.currentStreak : '–'}</span>
          <span className="mobile-streak-days">days</span>
        </button>,
        navbarRoot,
      )}

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {mobileCardOpen && (
            <motion.section
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-labelledby="mobile-streak-title"
              aria-modal="false"
              className="mobile-streak-card"
              exit={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.96,
                y: reduceMotion ? 0 : -8,
              }}
              initial={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.96,
                y: reduceMotion ? 0 : -8,
              }}
              id="mobile-streak-card"
              ref={cardRef}
              role="dialog"
              style={{ transformOrigin: 'top right' }}
              transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: 'easeOut' }}
            >
              <div className="mobile-streak-card-header">
                <h2 className="font-display text-lg font-semibold text-ink" id="mobile-streak-title">
                  Practice activity
                </h2>
                <button
                  aria-label="Close streak details"
                  className="mobile-streak-close"
                  onClick={() => {
                    setMobileCardOpen(false);
                    streakButtonRef.current?.focus();
                  }}
                  ref={closeButtonRef}
                  type="button"
                >
                  ×
                </button>
              </div>
              <PracticeActivityDetails
                {...activityDetails}
                animateStreakNumber={!mobileNumberHasAnimated.current}
                headingId="mobile-streak-current"
              />
            </motion.section>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
