import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StickyNote from '../components/StickyNote.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function getAttempt(attemptId, token) {
  const response = await fetch(`${apiBaseUrl}/api/v1/attempts/${attemptId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || 'Unable to load this attempt.');
  }

  return payload.attempt;
}

function formatTimestamp(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function Score({ label, result }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-display text-4xl font-bold tabular-nums text-ink sm:text-5xl">{result.score}</p>
        <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted">{label}</h3>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">{result.feedback}</p>
    </Card>
  );
}

export default function Scorecard() {
  const { attemptId } = useParams();
  const { token } = useAuth();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = useCallback(async (isCurrent = () => true) => {
    if (!isCurrent()) {
      return;
    }

    setAnalyzing(true);
    setError('');
    setAttempt((current) => current && {
      ...current,
      status: 'analyzing',
      analysisError: null,
    });

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/attempts/${attemptId}/analyze`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const payload = await response.json();
      if (!isCurrent()) {
        return;
      }
      if (payload.attempt) {
        setAttempt(payload.attempt);
      }
      if (!response.ok) {
        throw new Error(payload.message || 'Analysis failed. Please retry.');
      }
    } catch (requestError) {
      if (isCurrent()) {
        setError(requestError.message || 'Analysis failed. Please retry.');
      }
    } finally {
      if (isCurrent()) {
        setAnalyzing(false);
      }
    }
  }, [attemptId, token]);

  useEffect(() => {
    let active = true;

    async function loadAttempt() {
      setLoading(true);
      setError('');
      try {
        const loadedAttempt = await getAttempt(attemptId, token);
        if (!active) {
          return;
        }

        setAttempt(loadedAttempt);
        if (loadedAttempt.status === 'uploaded') {
          await runAnalysis(() => active);
        } else if (loadedAttempt.status === 'failed') {
          setError(loadedAttempt.analysisError || 'Analysis failed. Please retry.');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAttempt();
    return () => {
      active = false;
    };
  }, [attemptId, runAnalysis, token]);

  useEffect(() => {
    if (!attempt || attempt.status !== 'analyzing') {
      return undefined;
    }

    let active = true;
    let timeoutId;

    async function refreshAttempt() {
      try {
        const latestAttempt = await getAttempt(attemptId, token);
        if (!active) {
          return;
        }
        setAttempt(latestAttempt);
        if (latestAttempt.status === 'failed') {
          setError(latestAttempt.analysisError || 'Analysis failed. Please retry.');
        } else if (latestAttempt.status === 'analyzed') {
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      }

      if (active) {
        timeoutId = window.setTimeout(refreshAttempt, 2000);
      }
    }

    timeoutId = window.setTimeout(refreshAttempt, 2000);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [attempt, attemptId, token]);

  const metrics = attempt?.metrics;
  const scorecard = attempt?.scorecard;

  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-[1200px]">
        <PageHeader
          eyebrow="Attempt review"
          title="Your scorecard"
          back={
            <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-hover hover:text-accent" to="/prep">
              ← Back to daily prep
            </Link>
          }
        />

        {(loading || analyzing || attempt?.status === 'analyzing') && (
          <Card className="p-6" >
            <Spinner size="lg" label="Analyzing your attempt" />
            <p className="mt-3 text-sm text-text-muted">
              We are transcribing your recording and preparing feedback.
            </p>
          </Card>
        )}

        {error && (
          <Alert
            className="mt-6"
            title="Analysis unavailable"
            action={
              attempt && attempt.status !== 'analyzing' ? (
                <Button loading={analyzing} onClick={() => runAnalysis()}>
                  {analyzing ? 'Retrying' : 'Retry analysis'}
                </Button>
              ) : null
            }
          >
            {error}
          </Alert>
        )}

        {attempt?.status === 'analyzed' && metrics && scorecard && (
          <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 xl:grid-cols-[minmax(0,700px)_minmax(320px,1fr)]">
            <header className="min-w-0 lg:col-start-1 lg:row-start-1">
              <p className="section-label">{attempt.topicText}</p>
              <h1 className="mt-2 max-w-[18ch] font-display text-3xl font-semibold leading-[1.08] sm:text-4xl">
                Your notes for a steadier next take.
              </h1>
            </header>

            <section className="min-w-0 lg:col-start-1 lg:row-start-2">
              <h2 className="section-label mb-3">Your scores</h2>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <Score label="Structure" result={scorecard.structureScore} />
                <Score label="Content" result={scorecard.contentScore} />
                <Score label="Delivery" result={scorecard.deliveryScore} />
              </div>
            </section>

            <aside className="min-w-0 space-y-5 lg:sticky lg:top-[88px] lg:col-start-2 lg:row-start-1 lg:row-span-6 lg:self-start">
              <Card className="overflow-hidden p-3">
                <div className="grid aspect-[4/3] place-items-center rounded-lg border border-rule bg-paper-deep p-5 text-center">
                  <div>
                    <p className="section-label">Recording</p>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      Playback is not available in this scorecard view.
                    </p>
                  </div>
                </div>
              </Card>
              <StickyNote label="Your one focus for next time">
                {scorecard.focusForNext || scorecard.nextAttemptFocus}
              </StickyNote>
            </aside>

            <Card className="min-w-0 p-4 sm:p-6 lg:col-start-1 lg:row-start-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">The numbers</h2>
                <Badge tone="accent">This attempt</Badge>
              </div>
              <div className="mt-4 divide-y divide-rule">
                {[
                  ['Pace', `${metrics.wpm} words per minute`],
                  ['Words', metrics.wordCount],
                  ['Fillers', metrics.fillerWordCount],
                  ['Pauses over 2 seconds', metrics.pauseCount],
                ].map(([label, value]) => (
                  <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2 text-sm" key={label}>
                    <span className="text-muted">{label}</span>
                    <span className="font-semibold tabular-nums text-ink">{value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-sm text-muted">
                {Object.entries(metrics.fillerBreakdown)
                  .filter(([, count]) => count > 0)
                  .map(([filler, count]) => `${filler}: ${count}`)
                  .join(' · ') || 'No tracked fillers detected'}
              </p>
            </Card>

            <Card className="min-w-0 p-4 sm:p-6 lg:col-start-1 lg:row-start-4">
              <h2 className="font-display text-xl font-bold">Where to look</h2>
              <ol className="mt-4 divide-y divide-rule">
                {scorecard.mistakes.map((mistake, index) => (
                  <li className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 py-4 first:pt-0 last:pb-0" key={`${mistake.timestampSeconds}-${index}`}>
                    <time className="pt-1 text-sm font-bold tabular-nums text-accent">{formatTimestamp(mistake.timestampSeconds)}</time>
                    <div className="min-w-0">
                      <p className="font-semibold">{mistake.explanation}</p>
                      <p className="mt-2 text-sm leading-6 text-muted">Try: {mistake.improvedRewrite}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="min-w-0 p-4 sm:p-6 lg:col-start-1 lg:row-start-5">
              <h2 className="font-display text-xl font-bold">Progress vs previous attempt</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-rule bg-paper p-4">
                  <p className="text-sm text-muted">Previous focus</p>
                  <p className={`mt-2 font-semibold ${scorecard.previousFocusFollowed === true ? 'text-success' : scorecard.previousFocusFollowed === false ? 'text-warning' : 'text-text-muted'}`}>
                    {scorecard.previousFocusFollowed === true ? '↑ Followed' : scorecard.previousFocusFollowed === false ? '↓ Not followed' : '— No previous baseline'}
                  </p>
                </div>
                <div className="rounded-lg border border-rule bg-paper p-4">
                  <p className="text-sm text-muted">Regressions</p>
                  <p className={`mt-2 font-semibold ${scorecard.regressions?.length ? 'text-warning' : 'text-success'}`}>
                    {scorecard.regressions?.length ? `↓ ${scorecard.regressions.length} noted` : 'No regressions'}
                  </p>
                </div>
                <div className="rounded-lg border border-rule bg-paper p-4">
                  <p className="text-sm text-muted">Recurring issues</p>
                  <p className={`mt-2 font-semibold ${scorecard.recurringIssues?.length ? 'text-warning' : 'text-success'}`}>
                    {scorecard.recurringIssues?.length ? `↓ ${scorecard.recurringIssues.length} recurring` : 'None recurring'}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="min-w-0 p-4 sm:p-6 lg:col-start-1 lg:row-start-6">
              <h2 className="font-display text-xl font-bold">What to improve</h2>
              <ul className="mt-3 space-y-3 text-sm text-muted">
                {scorecard.improvements.map((improvement) => (
                  <li className="flex gap-3" key={improvement}><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />{improvement}</li>
                ))}
              </ul>
              <h3 className="mt-5 font-semibold">Body language</h3>
              <ul className="mt-2 space-y-3 text-sm text-muted">
                {scorecard.bodyLanguageNotes.map((note) => <li className="flex gap-3" key={note}><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />{note}</li>)}
              </ul>
              {scorecard.researchNotesUsed.length > 0 && (
                <>
                  <h3 className="mt-5 font-semibold">Research notes used</h3>
                  <ul className="mt-2 space-y-3 text-sm text-muted">
                    {scorecard.researchNotesUsed.map(({ noteIndex, explanation }) => (
                      <li className="flex gap-3" key={`${noteIndex}-${explanation}`}>
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                        Note {noteIndex + 1}: {attempt.notes[noteIndex]} — {explanation}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>
        )}
        {!loading && !error && attempt && !['analyzed', 'analyzing', 'failed'].includes(attempt.status) && (
          <div className="mt-6">
            <EmptyState title="No scorecard yet" description="This attempt has not produced a scorecard. It may still be waiting to be analyzed." />
          </div>
        )}
      </div>
    </main>
  );
}
