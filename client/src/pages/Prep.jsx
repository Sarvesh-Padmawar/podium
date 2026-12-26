import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import AnimatedHighlight from '../components/AnimatedHighlight.jsx';
import PracticeActivity from '../components/PracticeActivity.jsx';
import Spinner from '../components/Spinner.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const prepDurations = [5, 7, 10];
const entranceVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay, duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  }),
};

function formatTopicDate(date) {
  if (!date) return 'Today’s question';
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

function renderQuestion(text, topicVersion) {
  const words = [...text.matchAll(/\b[\p{L}]{5,}\b/gu)];
  const commonWords = new Set(['about', 'could', 'every', 'should', 'their', 'there', 'these', 'those', 'which', 'would']);
  const highlightedWord = words.find((word) => !commonWords.has(word[0].toLowerCase())) || words[0];
  if (!highlightedWord) return text;

  const start = highlightedWord.index;
  const end = start + highlightedWord[0].length;
  return (
    <>
      {text.slice(0, start)}
      <AnimatedHighlight animationKey={topicVersion}>{text.slice(start, end)}</AnimatedHighlight>
      {text.slice(end)}
    </>
  );
}

function TopicNavigation({ tracks, track, onChange }) {
  return (
    <div
      className="dashboard-topic-navigation mt-3 grid min-w-0 grid-cols-4 items-stretch border-b border-rule md:mt-[clamp(0.75rem,1.8vh,1.25rem)] md:flex md:items-end md:gap-7"
      role="tablist"
      aria-label="Topic tracks"
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
        const currentIndex = tabs.indexOf(document.activeElement);
        if (currentIndex < 0 || tabs.length === 0) return;
        event.preventDefault();
        const nextIndex = event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? tabs.length - 1
            : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
      }}
    >
      {tracks.map((item) => (
        <button
          aria-selected={track === item.id}
          className={`relative min-h-11 min-w-0 px-0.5 pb-2 text-[11px] font-medium leading-[1.15] transition-colors sm:text-xs md:shrink-0 md:px-0 md:pb-3 md:text-sm ${
            track === item.id ? 'text-ink' : 'text-muted hover:text-ink'
          }`}
          key={item.id}
          onClick={() => onChange(item.id)}
          role="tab"
          type="button"
        >
          {item.label}
          {track === item.id && (
            <motion.span
              className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
              layoutId="active-track"
              transition={{ duration: 0.24, ease: 'easeOut' }}
            />
          )}
        </button>
      ))}
    </div>
  );
}

function DurationSelector({ value, onChange }) {
  return (
    <div>
      <h2 className="section-label text-ink" id="prep-time-heading">Preparation time</h2>
      <div className="mt-3 flex gap-2" role="group" aria-labelledby="prep-time-heading">
        {prepDurations.map((minutes) => (
          <button
            aria-pressed={value === minutes}
            className={`relative isolate min-h-11 min-w-[72px] overflow-hidden rounded-md border px-4 text-sm font-semibold transition-colors ${
              value === minutes ? 'border-ink text-paper' : 'border-rule text-ink hover:bg-paper-deep'
            }`}
            key={minutes}
            onClick={() => onChange(minutes)}
            type="button"
          >
            {value === minutes && (
              <motion.span
                className="absolute inset-0 -z-10 bg-ink"
                layoutId="active-duration"
                transition={{ duration: 0.25, ease: 'easeInOut' }}
              />
            )}
            {minutes} min
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Prep({ onStart }) {
  const { token } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [track, setTrack] = useState('placement_hr');
  const [topicSource, setTopicSource] = useState('daily');
  const [topic, setTopic] = useState(null);
  const [topicVersion, setTopicVersion] = useState(0);
  const [date, setDate] = useState('');
  const [excludeIds, setExcludeIds] = useState([]);
  const [exhausted, setExhausted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tracksError, setTracksError] = useState('');
  const [prepMinutes, setPrepMinutes] = useState(5);
  const [shufflePending, setShufflePending] = useState(false);
  const [shuffleRotation, setShuffleRotation] = useState(0);
  const shuffleLock = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadTracks() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/v1/topics/tracks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message || 'Unable to load tracks.');
        }
        if (active) {
          setTracks(payload.tracks);
          setTracksError('');
        }
      } catch (requestError) {
        if (active) setTracksError(requestError.message);
      }
    }

    loadTracks();
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    let active = true;

    async function loadTopic() {
      setLoading(true);
      setError('');
      try {
        const query = new URLSearchParams({ track });
        excludeIds.forEach((id) => query.append('excludeIds', id));
        const endpoint = topicSource === 'shuffle' ? 'shuffle' : 'today';
        const response = await fetch(
          `${apiBaseUrl}/api/v1/topics/${endpoint}?${query}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            payload.message
              || `Unable to load ${topicSource === 'daily' ? 'today’s' : 'shuffle'} topic.`,
          );
        }
        if (active) {
          setTopic(payload.topic);
          setTopicVersion((version) => version + 1);
          setDate(payload.date || '');
          setExhausted(Boolean(payload.exhausted));
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) {
          setLoading(false);
          shuffleLock.current = false;
          setShufflePending(false);
        }
      }
    }

    loadTopic();
    return () => {
      active = false;
    };
  }, [excludeIds, track, token, topicSource]);

  function changeTrack(nextTrack) {
    setTrack(nextTrack);
    setExcludeIds([]);
    setTopicSource('daily');
    shuffleLock.current = false;
    setShufflePending(false);
  }

  function requestShuffle(source = 'shuffle') {
    if (shuffleLock.current || loading) return;
    shuffleLock.current = true;
    setShufflePending(true);
    setShuffleRotation((rotation) => rotation + 360);
    setTopicSource(source);
    setExcludeIds(topic ? [topic.id] : []);
  }

  function returnToToday() {
    if (loading) return;
    setTopicSource('daily');
    setExcludeIds([]);
  }

  const trackLabel = tracks.find((item) => item.id === track)?.label || 'Campus placement';

  return (
    <motion.main
      animate="visible"
      className="dashboard-prep mx-auto w-full max-w-[1440px]"
      initial="hidden"
    >
      <div className="dashboard-columns grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(300px,0.42fr)] md:gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.4fr)]">
        <article
          aria-labelledby="daily-question"
          className="dashboard-topic min-w-0 md:pr-8 lg:pr-12"
          data-track={track}
        >
          <motion.p className="section-label pt-1" custom={0.04} variants={entranceVariants}>
            {topicSource === 'daily' ? formatTopicDate(date) : 'A fresh question'}
          </motion.p>

          <motion.div custom={0.1} variants={entranceVariants}>
            <TopicNavigation tracks={tracks} track={track} onChange={changeTrack} />
          </motion.div>

          <motion.p className="section-label mt-3 text-accent md:mt-4" custom={0.18} variants={entranceVariants}>
            {trackLabel}
            {topicSource === 'shuffle' && <span className="ml-2 text-muted">/ shuffled</span>}
          </motion.p>

          {tracksError && <Alert className="mt-4" title="Could not load topic categories">{tracksError}</Alert>}

          <div
            aria-live="polite"
            className={`dashboard-question-frame relative mt-1 ${
              track === 'research'
                ? 'dashboard-research-question-frame'
                : 'min-h-[clamp(148px,22vh,190px)] sm:min-h-[clamp(158px,22vh,194px)] lg:min-h-[clamp(166px,23vh,198px)] md:h-[clamp(158px,22vh,194px)] md:shrink-0 lg:h-[clamp(166px,23vh,198px)]'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {topic ? (
                <motion.h1
                  animate={{ opacity: 1, y: 0 }}
                  className={`dashboard-question max-w-[900px] font-display font-medium leading-[1.14] tracking-[-0.035em] text-ink sm:text-[46px] md:text-[48px] lg:text-[clamp(2.75rem,6.2vh,3.625rem)] lg:leading-[1.1] ${
                    topic.text.length <= 72 ? 'dashboard-question-short' : topic.text.length <= 125 ? 'dashboard-question-medium' : 'dashboard-question-long'
                  }`}
                  exit={{ opacity: 0, y: -8 }}
                  initial={{ opacity: 0, y: 12 }}
                  key={`question-${topicVersion}`}
                  id="daily-question"
                  layoutId={topicSource === 'daily' ? 'practice-topic-question' : undefined}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  {renderQuestion(topic.text, topicVersion)}
                </motion.h1>
              ) : loading ? (
                <div className="grid min-h-[clamp(148px,22vh,190px)] place-items-center border-y border-rule" key="question-loading">
                  <Spinner label="Loading today’s question" />
                </div>
              ) : (
                <EmptyState key="empty-question" title="No question available" description="There is no topic to prepare right now. Try another track." />
              )}
            </AnimatePresence>
          </div>

          {topic && (
            <motion.div
              animate="visible"
              className="mt-1"
              initial="hidden"
              variants={entranceVariants}
              custom={0.3}
            >
              {track === 'research' ? (
                <div className="dashboard-question-description max-w-2xl">
                  <p className="section-label text-ink">Things to Explore</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[15px] leading-5 text-muted">
                    {topic.questions?.map((question, index) => (
                      <li key={`${topic.id}-explore-${index}`}>{question}</li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p className="dashboard-question-description max-w-2xl text-[15px] leading-6 text-muted">
                  {topicSource === 'daily'
                    ? 'Everyone gets this question today. Take a few minutes to gather your thoughts before you speak.'
                    : 'Take a few minutes to gather your thoughts before you speak.'}
                </p>
              )}
              {exhausted && (
                <p className="mt-3 text-sm leading-6 text-muted" role="status">
                  You’ve covered every question in this track. Here’s the least recently spoken one.
                </p>
              )}
              {error && <Alert className="mt-4" title="Could not load another question">{error}</Alert>}
            </motion.div>
          )}

          {!topic && error && <Alert className="mt-4" title="Could not load today’s question">{error}</Alert>}

          <motion.section
            animate="visible"
            className="dashboard-controls mt-5 border-t border-rule pt-4 lg:mt-[clamp(1rem,2.4vh,1.4rem)] lg:pt-[clamp(0.75rem,1.8vh,1.25rem)]"
            initial="hidden"
            variants={entranceVariants}
            custom={0.4}
            aria-label="Preparation controls"
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="sm:mt-9">
                <DurationSelector value={prepMinutes} onChange={setPrepMinutes} />
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[240px]">
                <Button
                  className="group w-full justify-between rounded-md px-4 py-3 text-base"
                  disabled={!topic || loading}
                  onClick={() => onStart({
                    topic,
                    date,
                    topicSource,
                    track,
                    exhausted,
                    prepMinutes,
                  })}
                >
                  <span>Start prep</span>
                  <span
                    aria-hidden="true"
                    className="text-lg leading-none transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Button>
                <Button
                  className="group w-full justify-between rounded-md px-4 py-2.5 text-sm"
                  disabled={!topic || loading || shufflePending}
                  onClick={() => requestShuffle()}
                  variant="secondary"
                >
                  <span>{topicSource === 'daily' ? 'Shuffle question' : 'Another question'}</span>
                  <motion.svg
                    animate={{ rotate: shuffleRotation }}
                    aria-hidden="true"
                    className="h-4 w-4 text-muted"
                    fill="none"
                    transition={{ duration: 0.55, ease: 'easeInOut' }}
                    viewBox="0 0 20 20"
                  >
                    <path d="M15.5 5.5h2v2M17.3 6.3l-2.1 2.1a7 7 0 0 1-9.9 0L3 6.1M4.5 14.5h-2v-2M2.7 13.7l2.1-2.1a7 7 0 0 1 9.9 0L17 13.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                  </motion.svg>
                </Button>
                <button
                  aria-hidden={topicSource !== 'shuffle'}
                  className={`min-h-10 text-xs font-medium text-muted underline decoration-rule underline-offset-4 transition-colors hover:text-ink disabled:opacity-50 ${
                    topicSource !== 'shuffle' ? 'invisible' : ''
                  }`}
                  disabled={topicSource !== 'shuffle' || loading}
                  onClick={returnToToday}
                  tabIndex={topicSource === 'shuffle' ? undefined : -1}
                  type="button"
                >
                  Back to today’s question
                </button>
              </div>
            </div>
          </motion.section>
        </article>

        <motion.div className="dashboard-activity-wrapper" custom={0.22} variants={entranceVariants}>
          <PracticeActivity />
        </motion.div>
      </div>
    </motion.main>
  );
}
