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
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-muted">{label}</h3>
        <p className="text-3xl font-bold text-accent-hover">{result.score}<span className="text-base font-medium text-text-subtle">/10</span></p>
      </div>
      <p className="mt-3 text-sm leading-6 text-text-muted">{result.feedback}</p>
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
    <main className="min-h-[calc(100vh-4rem)] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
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
          <div className="mt-6 space-y-6">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Speech metrics</h2>
                <Badge tone="accent">This attempt</Badge>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['WPM', metrics.wpm],
                  ['Words', metrics.wordCount],
                  ['Fillers', metrics.fillerWordCount],
                  ['Pauses', metrics.pauseCount],
                ].map(([label, value]) => (
                  <div className="rounded-lg border border-border bg-bg p-4" key={label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">{label}</p>
                    <p className="mt-2 text-2xl font-bold text-text">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-text-muted">
                {Object.entries(metrics.fillerBreakdown)
                  .filter(([, count]) => count > 0)
                  .map(([filler, count]) => `${filler}: ${count}`)
                  .join(' · ') || 'No tracked fillers detected'}
              </p>
            </Card>

            <section>
              <h2 className="mb-3 text-lg font-semibold">Scores</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <Score label="Structure" result={scorecard.structureScore} />
                <Score label="Content" result={scorecard.contentScore} />
                <Score label="Delivery" result={scorecard.deliveryScore} />
              </div>
            </section>

            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Mistakes timeline</h2>
              <ol className="mt-5 space-y-0">
                {scorecard.mistakes.map((mistake, index) => (
                  <li className="grid grid-cols-[52px_1fr] gap-3 pb-5 last:pb-0" key={`${mistake.timestampSeconds}-${index}`}>
                    <time className="pt-1 text-sm font-bold tabular-nums text-accent-hover">{formatTimestamp(mistake.timestampSeconds)}</time>
                    <div className="relative border-l border-border pl-5">
                      <span className="absolute -left-1.5 top-1 h-3 w-3 rounded-full border-2 border-bg bg-accent" aria-hidden="true" />
                      <p className="font-semibold">{mistake.explanation}</p>
                      <p className="mt-2 text-sm leading-6 text-text-muted">
                        Try: {mistake.improvedRewrite}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="border-accent/40 bg-accent-soft p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Badge tone="accent">Focus for next time</Badge>
              </div>
              <p className="mt-4 text-lg font-semibold leading-7 text-text">{scorecard.focusForNext || scorecard.nextAttemptFocus}</p>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Progress vs previous attempt</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-bg p-4">
                  <p className="text-xs text-text-subtle">Previous focus</p>
                  <p className={`mt-2 font-semibold ${scorecard.previousFocusFollowed === true ? 'text-success' : scorecard.previousFocusFollowed === false ? 'text-warning' : 'text-text-muted'}`}>
                    {scorecard.previousFocusFollowed === true ? '↑ Followed' : scorecard.previousFocusFollowed === false ? '↓ Not followed' : '— No previous baseline'}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-bg p-4">
                  <p className="text-xs text-text-subtle">Regressions</p>
                  <p className={`mt-2 font-semibold ${scorecard.regressions?.length ? 'text-warning' : 'text-success'}`}>
                    {scorecard.regressions?.length ? `↓ ${scorecard.regressions.length} noted` : 'No regressions'}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-bg p-4">
                  <p className="text-xs text-text-subtle">Recurring issues</p>
                  <p className={`mt-2 font-semibold ${scorecard.recurringIssues?.length ? 'text-warning' : 'text-success'}`}>
                    {scorecard.recurringIssues?.length ? `↓ ${scorecard.recurringIssues.length} recurring` : 'None recurring'}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold">What to improve</h2>
              <ul className="mt-3 space-y-2 text-sm text-text-muted">
                {scorecard.improvements.map((improvement) => (
                  <li className="flex gap-3" key={improvement}><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />{improvement}</li>
                ))}
              </ul>
              <h3 className="mt-5 font-semibold">Body language</h3>
              <ul className="mt-2 space-y-2 text-sm text-text-muted">
                {scorecard.bodyLanguageNotes.map((note) => <li className="flex gap-3" key={note}><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />{note}</li>)}
              </ul>
              {scorecard.researchNotesUsed.length > 0 && (
                <>
                  <h3 className="mt-5 font-semibold">Research notes used</h3>
                  <ul className="mt-2 space-y-2 text-sm text-text-muted">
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
