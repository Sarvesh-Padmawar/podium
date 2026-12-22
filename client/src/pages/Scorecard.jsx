import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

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
    <section className="rounded-lg border border-slate-700 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{label}</h3>
        <p className="text-xl font-bold">{result.score}/10</p>
      </div>
      <p className="mt-2 text-sm text-slate-300">{result.feedback}</p>
    </section>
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
    <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-8">
      <div className="mx-auto max-w-3xl">
        <Link className="text-sm text-indigo-300 hover:text-indigo-200" to="/prep">
          Back to daily prep
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Your scorecard</h1>

        {(loading || analyzing || attempt?.status === 'analyzing') && (
          <section className="mt-6 rounded-lg border border-slate-700 p-5" aria-live="polite">
            <p className="font-semibold">Analyzing your attempt...</p>
            <p className="mt-2 text-sm text-slate-300">
              We are transcribing your recording and preparing feedback.
            </p>
          </section>
        )}

        {error && (
          <section className="mt-6 rounded-lg border border-red-800 p-5">
            <p className="text-red-300" role="alert">{error}</p>
            {attempt && attempt.status !== 'analyzing' && (
              <button
                className="mt-4 rounded-md bg-indigo-600 px-4 py-2 font-semibold hover:bg-indigo-500 disabled:opacity-60"
                type="button"
                disabled={analyzing}
                onClick={() => runAnalysis()}
              >
                {analyzing ? 'Retrying...' : 'Retry analysis'}
              </button>
            )}
          </section>
        )}

        {attempt?.status === 'analyzed' && metrics && scorecard && (
          <div className="mt-6 space-y-6">
            <section className="rounded-lg border border-slate-700 p-5">
              <h2 className="text-lg font-semibold">Speech metrics</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <p><span className="block text-sm text-slate-400">WPM</span><strong>{metrics.wpm}</strong></p>
                <p><span className="block text-sm text-slate-400">Words</span><strong>{metrics.wordCount}</strong></p>
                <p><span className="block text-sm text-slate-400">Fillers</span><strong>{metrics.fillerWordCount}</strong></p>
                <p><span className="block text-sm text-slate-400">Pauses</span><strong>{metrics.pauseCount}</strong></p>
              </div>
              <p className="mt-3 text-sm text-slate-300">
                {Object.entries(metrics.fillerBreakdown)
                  .filter(([, count]) => count > 0)
                  .map(([filler, count]) => `${filler}: ${count}`)
                  .join(' · ') || 'No tracked fillers detected'}
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Scores</h2>
              <Score label="Structure" result={scorecard.structureScore} />
              <Score label="Content" result={scorecard.contentScore} />
              <Score label="Delivery" result={scorecard.deliveryScore} />
            </section>

            <section className="rounded-lg border border-slate-700 p-5">
              <h2 className="text-lg font-semibold">Three moments to improve</h2>
              <ol className="mt-3 space-y-4">
                {scorecard.mistakes.map((mistake, index) => (
                  <li className="border-t border-slate-800 pt-3" key={`${mistake.timestampSeconds}-${index}`}>
                    <p className="font-semibold text-indigo-300">
                      {formatTimestamp(mistake.timestampSeconds)} · {mistake.mistake}
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      Try: {mistake.improvedRewrite}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-lg border border-slate-700 p-5">
              <h2 className="text-lg font-semibold">Focus for tomorrow</h2>
              <p className="mt-2 text-slate-200">{scorecard.nextAttemptFocus}</p>
            </section>

            <section className="rounded-lg border border-slate-700 p-5">
              <h2 className="text-lg font-semibold">What to improve</h2>
              <ul className="mt-3 list-inside list-disc space-y-1 text-slate-300">
                {scorecard.improvements.map((improvement) => (
                  <li key={improvement}>{improvement}</li>
                ))}
              </ul>
              <h3 className="mt-5 font-semibold">Body language</h3>
              <ul className="mt-2 list-inside list-disc space-y-1 text-slate-300">
                {scorecard.bodyLanguageNotes.map((note) => <li key={note}>{note}</li>)}
              </ul>
              {scorecard.researchNotesUsed.length > 0 && (
                <>
                  <h3 className="mt-5 font-semibold">Research notes used</h3>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-slate-300">
                    {scorecard.researchNotesUsed.map(({ noteIndex, explanation }) => (
                      <li key={`${noteIndex}-${explanation}`}>
                        Note {noteIndex + 1}: {attempt.notes[noteIndex]} — {explanation}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
