import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export default function Prep() {
  const { token } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [track, setTrack] = useState('placement_hr');
  const [topic, setTopic] = useState(null);
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTracks() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/v1/topics/tracks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.message || 'Unable to load tracks.');
        }

        setTracks(payload.tracks);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    loadTracks();
  }, [token]);

  useEffect(() => {
    let active = true;

    async function loadTopic() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `${apiBaseUrl}/api/v1/topics/today?track=${encodeURIComponent(track)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.message || 'Unable to load today’s topic.');
        }

        if (active) {
          setTopic(payload.topic);
          setDate(payload.date);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
          setTopic(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTopic();
    return () => {
      active = false;
    };
  }, [track, token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
      <section className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
          Daily prep
        </p>
        <h1 className="mt-3 text-3xl font-bold">Today’s topic</h1>

        <label className="mt-6 block text-sm font-semibold text-slate-200" htmlFor="track">
          Track
        </label>
        <select
          id="track"
          className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 text-white"
          value={track}
          onChange={(event) => setTrack(event.target.value)}
        >
          {tracks.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>

        {loading && (
          <p className="mt-6 text-slate-300">Loading today’s topic...</p>
        )}
        {error && (
          <p className="mt-6 text-red-300" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && topic && (
          <div className="mt-6 rounded-xl border border-indigo-500/40 bg-indigo-950/40 p-5">
            <p className="text-sm text-indigo-200">IST date: {date}</p>
            <p className="mt-3 text-xl font-semibold leading-relaxed">
              {topic.text}
            </p>
            <Link
              className="mt-5 inline-flex w-full justify-center rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500"
              to={`/practice?track=${encodeURIComponent(track)}`}
            >
              Start today’s practice
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
