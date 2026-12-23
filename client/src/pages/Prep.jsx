import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Card from '../components/Card.jsx';
import Select from '../components/Select.jsx';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export default function Prep() {
  const { token } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [track, setTrack] = useState('placement_hr');
  const [topicSource, setTopicSource] = useState('daily');
  const [topic, setTopic] = useState(null);
  const [date, setDate] = useState('');
  const [excludeIds, setExcludeIds] = useState([]);
  const [exhausted, setExhausted] = useState(false);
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
      setTopic(null);
      setExhausted(false);

      try {
        const query = new URLSearchParams({ track });
        excludeIds.forEach((id) => query.append('excludeIds', id));
        const endpoint = topicSource === 'shuffle' ? 'shuffle' : 'today';
        const response = await fetch(
          `${apiBaseUrl}/api/v1/topics/${endpoint}?${query}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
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
          setDate(payload.date || '');
          setExhausted(Boolean(payload.exhausted));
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
  }, [excludeIds, track, token, topicSource]);

  function chooseTopicSource(source) {
    setTopicSource(source);
    setExcludeIds([]);
  }

  function changeTrack(event) {
    setTrack(event.target.value);
    setExcludeIds([]);
  }

  function spinAgain() {
    if (topic) {
      setExcludeIds((currentIds) => (
        currentIds.includes(topic.id) ? currentIds : [...currentIds, topic.id]
      ));
    }
  }

  const practiceSearch = new URLSearchParams({ track, topicSource });

  return (
    <main className="min-h-[calc(100vh-4rem)] px-4 py-8 sm:px-6 sm:py-10">
      <section className="mx-auto w-full max-w-2xl">
        <PageHeader eyebrow="Daily prep" title={topicSource === 'daily' ? 'Today’s topic' : 'Shuffle'} description="Choose a track and topic, then begin a focused practice session." />

        <div className="mt-6 flex gap-3" role="group" aria-label="Topic source">
          <Button
            variant={topicSource === 'daily' ? 'primary' : 'secondary'}
            aria-pressed={topicSource === 'daily'}
            onClick={() => chooseTopicSource('daily')}
          >
            Today&apos;s topic
          </Button>
          <Button
            variant={topicSource === 'shuffle' ? 'primary' : 'secondary'}
            aria-pressed={topicSource === 'shuffle'}
            onClick={() => chooseTopicSource('shuffle')}
          >
            Shuffle
          </Button>
        </div>

        <Select id="track" label="Track" value={track} onChange={changeTrack}>
          {tracks.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>

        {loading && <Card className="mt-6 p-6"><Spinner label={`Loading ${topicSource === 'daily' ? 'today’s' : 'shuffle'} topic`} /></Card>}
        {error && <Alert className="mt-6" title="Could not load prep">{error}</Alert>}
        {!loading && !error && exhausted && (
          <Alert className="mt-6" title="You’ve covered every topic">
            This track has no unspoken topics left. Here’s the least recently spoken topic.
          </Alert>
        )}
        {!loading && !error && topic && (
          <Card className="mt-6 border-accent/30 p-5 sm:p-6">
            <Badge tone="accent">
              {topicSource === 'daily' ? `IST date: ${date}` : 'Shuffle topic'}
            </Badge>
            <p className="mt-5 text-xl font-semibold leading-8 text-text">
              {topic.text}
            </p>
            {topicSource === 'shuffle' && (
              <Button
                className="mt-6 w-full"
                variant="secondary"
                onClick={spinAgain}
                loading={loading}
              >
                Spin again
              </Button>
            )}
            <Link
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-4 py-2.5 font-semibold text-white hover:bg-accent-hover"
              to={{ pathname: '/practice', search: `?${practiceSearch}` }}
              state={{ topic, date, topicSource, track, exhausted }}
            >
              {topicSource === 'daily' ? 'Start today’s practice' : 'Start shuffle practice'}
            </Link>
          </Card>
        )}
        {!loading && !error && !topic && (
          <div className="mt-6">
            <EmptyState title="No topic available" description="There is no topic to prepare right now. Try another track." />
          </div>
        )}
      </section>
    </main>
  );
}
