import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Select from '../components/Select.jsx';
import Badge from '../components/Badge.jsx';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const researchDurations = [5, 6, 7, 8, 9, 10];
const speakingDurations = [60, 75, 90, 120, 180, 240, 300];
const noteLimit = 4;
const noteCharacterLimit = 120;
const videoBitrate = 350_000;
const mimeTypeCandidates = [
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
];

const stages = ['topic', 'research', 'speaking', 'review', 'complete'];

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function getSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }

  return mimeTypeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function getCameraError(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return 'Camera or microphone permission was denied. Allow access in your browser settings, then retry.';
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No camera or microphone was found. Connect a device and retry.';
  }
  return 'The camera or microphone could not be opened. Check browser permissions and try again.';
}

function blobSize(blob) {
  return `${(blob.size / (1024 * 1024)).toFixed(2)} MB (${blob.size.toLocaleString()} bytes)`;
}

async function readApiResponse(response, fallbackMessage) {
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(fallbackMessage);
  }

  if (!response.ok) {
    throw new Error(payload.message || fallbackMessage);
  }

  return payload;
}

function uploadRecordingToCloudinary(signature, blob, onProgress) {
  const formData = new FormData();
  formData.append('file', blob, `recording.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`);
  formData.append('api_key', signature.apiKey);
  formData.append('timestamp', signature.timestamp);
  formData.append('signature', signature.signature);
  formData.append('asset_folder', signature.folder);
  formData.append('public_id', signature.publicId);
  formData.append('type', signature.type);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/video/upload`,
    );
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    request.addEventListener('error', () => {
      reject(new Error('The upload connection failed. Check your connection and retry.'));
    });
    request.addEventListener('load', () => {
      let payload;
      try {
        payload = JSON.parse(request.responseText);
      } catch {
        reject(new Error('Cloudinary returned an unreadable upload response.'));
        return;
      }

      if (request.status < 200 || request.status >= 300) {
        reject(new Error(payload.error?.message || 'Cloudinary could not upload this recording.'));
        return;
      }

      resolve(payload);
    });
    request.send(formData);
  });
}

export default function Practice({ session, onBack }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const track = session.track || 'placement_hr';
  const topicSource = session.topicSource === 'shuffle' ? 'shuffle' : 'daily';
  const selectedTopic = session;
  const [tracks, setTracks] = useState([]);
  const [topic, setTopic] = useState(null);
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('topic');
  const [researchMinutes, setResearchMinutes] = useState(session.prepMinutes || 5);
  const [notes, setNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteError, setNoteError] = useState('');
  const [speakingSeconds, setSpeakingSeconds] = useState(60);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [cameraStatus, setCameraStatus] = useState('idle');
  const [cameraRetry, setCameraRetry] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isStartingRecording, setIsStartingRecording] = useState(false);
  const [isFinishingRecording, setIsFinishingRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [take1, setTake1] = useState(null);
  const [take2, setTake2] = useState(null);
  const [selectedTakeNumber, setSelectedTakeNumber] = useState(1);
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [pendingUpload, setPendingUpload] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const deadlineRef = useRef(0);
  const recordingDeadlineRef = useRef(0);
  const recordingDurationRef = useRef(0);
  const recordingRemainingRef = useRef(0);
  const recordingPausedRef = useRef(false);
  const objectUrlsRef = useRef([]);
  const mountedRef = useRef(true);
  const uploadInProgressRef = useRef(false);

  useEffect(() => {
    document.body.classList.toggle('is-recording-mode', isRecording);
    return () => document.body.classList.remove('is-recording-mode');
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording) return undefined;

    function handleRecordingKeys(event) {
      const target = event.target;
      if (target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]')) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        if (!isFinishingRecording) finishRecording();
      } else if (event.key === 'Escape' && !isFinishingRecording) {
        if (window.confirm('Cancel this recording and return to prep?')) {
          onBack();
        }
      }
    }

    window.addEventListener('keydown', handleRecordingKeys);
    return () => window.removeEventListener('keydown', handleRecordingKeys);
  }, [isFinishingRecording, isRecording, onBack]);

  useEffect(() => {
    let active = true;

    async function loadPracticeData() {
      setLoading(true);
      setError('');

      try {
        const topicPath = topicSource === 'shuffle' ? 'shuffle' : 'today';
        const [tracksResponse, topicResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/api/v1/topics/tracks`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          selectedTopic
            ? Promise.resolve(null)
            : fetch(
              `${apiBaseUrl}/api/v1/topics/${topicPath}?track=${encodeURIComponent(track)}`,
              { headers: { Authorization: `Bearer ${token}` } },
            ),
        ]);
        const tracksPayload = await tracksResponse.json();
        const topicPayload = selectedTopic
          || await topicResponse.json();

        if (!tracksResponse.ok) {
          throw new Error(tracksPayload.message || 'Unable to load tracks.');
        }
        if (topicResponse && !topicResponse.ok) {
          throw new Error(
            topicPayload.message
              || `Unable to load ${topicSource === 'daily' ? 'today’s' : 'shuffle'} topic.`,
          );
        }

        if (active) {
          setTracks(tracksPayload.tracks);
          setTopic(topicPayload.topic);
          setDate(topicPayload.date || '');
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

    loadPracticeData();
    return () => {
      active = false;
    };
  }, [selectedTopic, token, topicSource, track]);

  useEffect(() => {
    if (stage !== 'research') {
      return undefined;
    }

    const deadline = performance.now() + researchMinutes * 60_000;
    deadlineRef.current = deadline;

    function updateCountdown() {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setRemainingSeconds(remaining);
      if (remaining === 0) {
        setStage('speaking');
      }
    }

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 250);
    document.addEventListener('visibilitychange', updateCountdown);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateCountdown);
    };
  }, [researchMinutes, stage]);

  useEffect(() => {
    if (!isRecording || isPaused) {
      return undefined;
    }

    function updateCountdown() {
      const remainingMs = Math.max(
        0,
        recordingDeadlineRef.current - performance.now(),
      );
      const durationMs = recordingDurationRef.current;
      const remaining = Math.ceil(remainingMs / 1000);
      const progress = durationMs > 0
        ? ((durationMs - remainingMs) / durationMs) * 100
        : 0;

      recordingRemainingRef.current = remainingMs;
      setRemainingSeconds(remaining);
      setRecordingProgress(Math.min(100, Math.max(0, progress)));
      if (remainingMs === 0 && recorderRef.current?.state === 'recording') {
        recorderRef.current.stop();
      }
    }

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 250);
    document.addEventListener('visibilitychange', updateCountdown);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateCountdown);
    };
  }, [isPaused, isRecording]);

  useEffect(() => {
    if (stage !== 'speaking') {
      return undefined;
    }

    let active = true;

    async function openCamera() {
      setCameraStatus('requesting');
      setCameraError('');
      setMediaError('');

      if (!window.isSecureContext) {
        setCameraStatus('error');
        setCameraError('Camera access requires HTTPS or localhost. Open this page in a secure context.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setCameraStatus('error');
        setCameraError('This browser does not support camera recording with MediaRecorder.');
        return;
      }

      const selectedMimeType = getSupportedMimeType();
      if (!selectedMimeType) {
        setCameraStatus('error');
        setCameraError('This browser does not support a compatible recording format (WebM or MP4).');
        return;
      }

      setMimeType(selectedMimeType);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 24, max: 24 },
          },
        });

        if (!active) {
          stream.getTracks().forEach((mediaTrack) => mediaTrack.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraStatus('ready');
      } catch (requestError) {
        if (active) {
          setCameraStatus('error');
          setCameraError(getCameraError(requestError));
        }
      }
    }

    const requestId = window.setTimeout(openCamera, 0);

    return () => {
      active = false;
      window.clearTimeout(requestId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((mediaTrack) => mediaTrack.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [cameraRetry, stage]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((mediaTrack) => mediaTrack.stop());
        streamRef.current = null;
      }
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function addNote(event) {
    event.preventDefault();
    const note = noteDraft.trim();

    if (!note) {
      setNoteError('Write a note before adding it.');
      return;
    }
    if (note.length > noteCharacterLimit) {
      setNoteError(`Keep each note to ${noteCharacterLimit} characters or fewer.`);
      return;
    }
    if (notes.length >= noteLimit) {
      setNoteError(`You can keep up to ${noteLimit} notes.`);
      return;
    }

    setNotes((currentNotes) => [...currentNotes, note]);
    setNoteDraft('');
    setNoteError('');
  }

  function removeNote(indexToRemove) {
    setNotes((currentNotes) => currentNotes.filter((_, index) => index !== indexToRemove));
    setNoteError('');
  }

  function startRecording() {
    setMediaError('');
    if (!streamRef.current || !mimeType) {
      setMediaError('Camera preview is not ready yet. Wait for access or retry the camera.');
      return;
    }

    try {
      const recorder = new MediaRecorder(streamRef.current, {
        mimeType,
        videoBitsPerSecond: videoBitrate,
      });
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      recorder.onerror = () => {
        setMediaError('Recording encountered a browser error. The captured portion will be available if possible.');
        setIsStartingRecording(false);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      };
      recorder.onstart = () => {
        if (!mountedRef.current) {
          recorder.stop();
          return;
        }

        const durationMs = speakingSeconds * 1000;
        recordingDurationRef.current = durationMs;
        recordingRemainingRef.current = durationMs;
        recordingPausedRef.current = false;
        recordingDeadlineRef.current = performance.now() + durationMs;
        setRemainingSeconds(speakingSeconds);
        setRecordingProgress(0);
        setIsPaused(false);
        setIsStartingRecording(false);
        setIsRecording(true);
      };
      recorder.onpause = () => {
        const remainingMs = Math.max(
          0,
          recordingDeadlineRef.current - performance.now(),
        );
        if (remainingMs === 0) {
          recorder.stop();
          return;
        }

        const durationMs = recordingDurationRef.current;
        recordingRemainingRef.current = remainingMs;
        recordingPausedRef.current = true;
        setRemainingSeconds(Math.ceil(remainingMs / 1000));
        setRecordingProgress(
          Math.min(100, Math.max(0, ((durationMs - remainingMs) / durationMs) * 100)),
        );
        setIsPaused(true);
      };
      recorder.onresume = () => {
        recordingDeadlineRef.current = performance.now() + recordingRemainingRef.current;
        recordingPausedRef.current = false;
        setIsPaused(false);
      };
      recorder.onstop = () => {
        if (!mountedRef.current) {
          return;
        }

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType,
        });
        const url = URL.createObjectURL(blob);
        objectUrlsRef.current.push(url);
        const remainingMs = recordingPausedRef.current
          ? recordingRemainingRef.current
          : Math.max(0, recordingDeadlineRef.current - performance.now());
        const durationMs = recordingDurationRef.current;
        const speakingDurationSec = Math.max(
          1,
          Math.round((durationMs - remainingMs) / 1000),
        );
        const take = { blob, url, speakingDurationSec };
        setRemainingSeconds(Math.ceil(remainingMs / 1000));
        setRecordingProgress(
          durationMs > 0
            ? Math.min(100, Math.max(0, ((durationMs - remainingMs) / durationMs) * 100))
            : 0,
        );
        recordingPausedRef.current = false;

        if (take1) {
          setTake2(take);
        } else {
          setTake1(take);
        }
        setIsPaused(false);
        setIsStartingRecording(false);
        setIsFinishingRecording(false);
        setIsRecording(false);
        setStage('review');
      };

      recorder.start(1000);
      setIsStartingRecording(true);
    } catch (recordingError) {
      setIsStartingRecording(false);
      setMediaError(
        recordingError.message || 'The browser could not start recording. Check media support and try again.',
      );
    }
  }

  function toggleRecordingPause() {
    const recorder = recorderRef.current;
    if (!recorder) {
      return;
    }

    try {
      if (recorder.state === 'recording') {
        recorder.pause();
      } else if (recorder.state === 'paused') {
        recorder.resume();
      }
    } catch (recordingError) {
      setMediaError(
        recordingError.message || 'The browser could not pause or resume this recording.',
      );
    }
  }

  function finishRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      return;
    }

    setIsFinishingRecording(true);
    try {
      recorder.stop();
    } catch (recordingError) {
      setIsFinishingRecording(false);
      setMediaError(
        recordingError.message || 'The browser could not finish this recording.',
      );
    }
  }

  async function continueWithSelectedTake() {
    if (uploadInProgressRef.current) {
      return;
    }

    const selectedTake = selectedTakeNumber === 2 ? take2 : take1;
    if (!selectedTake) {
      setUploadError('Choose a recording before continuing.');
      return;
    }

    uploadInProgressRef.current = true;
    setUploadError('');
    setUploadProgress(0);

    try {
      let uploadedAsset = pendingUpload;
      if (!uploadedAsset) {
        setUploadStatus('signing');
        const signatureResponse = await fetch(`${apiBaseUrl}/api/v1/uploads/sign`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        });
        const signature = await readApiResponse(
          signatureResponse,
          'Unable to prepare a secure upload. Please retry.',
        );

        setUploadStatus('uploading');
        const uploadResponse = await uploadRecordingToCloudinary(
          signature,
          selectedTake.blob,
          setUploadProgress,
        );
        const unexpectedDetails = [];
        if (uploadResponse.public_id !== signature.publicId) {
          unexpectedDetails.push('public ID');
        }
        if (uploadResponse.type !== 'authenticated') {
          unexpectedDetails.push('private delivery type');
        }
        if (uploadResponse.resource_type !== 'video') {
          unexpectedDetails.push('video resource type');
        }
        if (!Number.isInteger(uploadResponse.bytes) || uploadResponse.bytes < 1) {
          unexpectedDetails.push('file size');
        }
        if (unexpectedDetails.length > 0) {
          throw new Error(
            `Cloudinary accepted the upload but returned unexpected ${unexpectedDetails.join(', ')}. Check the asset in Cloudinary before retrying; it may already have uploaded.`,
          );
        }

        uploadedAsset = {
          takeNumber: selectedTakeNumber,
          cloudinaryPublicId: uploadResponse.public_id,
          bytes: uploadResponse.bytes,
          mimeType: selectedTake.blob.type,
          speakingDurationSec: selectedTake.speakingDurationSec,
        };
        setPendingUpload(uploadedAsset);
      }

      setUploadStatus('creating');
      const attemptResponse = await fetch(`${apiBaseUrl}/api/v1/attempts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          track,
          topicSource,
          takeNumber: uploadedAsset.takeNumber,
          topicId: topic.id,
          notes,
          speakingDurationSec: uploadedAsset.speakingDurationSec,
          cloudinaryPublicId: uploadedAsset.cloudinaryPublicId,
          bytes: uploadedAsset.bytes,
          mimeType: uploadedAsset.mimeType,
        }),
      });
      const result = await readApiResponse(
        attemptResponse,
        'The video uploaded, but its attempt could not be saved. Retry to finish saving it.',
      );

      setUploadStatus('success');
      finishSession();
      navigate(`/attempts/${result.attempt.id}/scorecard`);
    } catch (requestError) {
      setUploadStatus('error');
      setUploadError(requestError.message || 'The recording could not be saved. Please retry.');
    } finally {
      uploadInProgressRef.current = false;
    }
  }

  function finishSession() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((mediaTrack) => mediaTrack.stop());
      streamRef.current = null;
    }
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
    setTake1(null);
    setTake2(null);
    setStage('complete');
  }

  const trackLabel = tracks.find((item) => item.id === track)?.label || track.replace(/_/g, ' ');
  const activeStageIndex = stages.indexOf(stage);
  const isUploadingAttempt = ['signing', 'uploading', 'creating'].includes(uploadStatus);
  const takeLabel = take1 ? 'Take 2' : 'Take 1';

  function confirmCancelRecording() {
    if (window.confirm('Cancel this recording and return to prep?')) {
      onBack();
    }
  }

  return (
    <main className="w-full">
      <section className="mx-auto w-full max-w-[1200px]">
        {isRecording ? (
          <div className="mb-5 grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-rule pb-3">
            <span className="min-h-11 inline-flex items-center font-display text-base font-bold text-ink">Oratrum</span>
            <p className="text-center text-sm font-semibold text-ink">{takeLabel} · {speakingSeconds} second round</p>
            <Button className="justify-self-end" variant="ghost" onClick={confirmCancelRecording}>Cancel</Button>
          </div>
        ) : (
          <PageHeader
            eyebrow="Practice session"
            title="Your daily speaking practice"
            back={
              <button
                className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-hover hover:text-accent"
                onClick={onBack}
                type="button"
              >
                ← Back to topic
              </button>
            }
          />
        )}
        {!isRecording && <ol className="mb-6 grid grid-cols-5 gap-1 text-center text-sm sm:gap-2" aria-label="Practice stages">
            {['Topic', 'Research', 'Speak', 'Review', 'Done'].map((label, index) => (
              <li
                className={`min-h-11 rounded-lg px-1 py-3 ${
                  index <= activeStageIndex
                    ? 'border-[1.5px] border-ink bg-marker font-semibold text-ink'
                    : 'border-[1.5px] border-rule bg-paper text-muted'
                }`}
                key={label}
              >
                {label}
              </li>
            ))}
        </ol>}

        {loading && <Card className="p-6"><Spinner label="Loading today’s topic" /></Card>}
        {error && <Alert className="mt-6" title="Could not load practice">{error}</Alert>}
        {!loading && !error && !topic && <EmptyState title="No topic available" description="Choose another track or return to prep to try again." action={<Button variant="secondary" onClick={() => setStage('topic')}>Reset stage</Button>} />}

        {!loading && !error && topic && (
          <div className="mt-6 space-y-5">
            {stage === 'topic' && (
              <Card className="p-5 sm:p-6">
                <Badge tone="accent">
                  {topicSource === 'daily'
                    ? `${trackLabel} · IST date: ${date}`
                    : `${trackLabel} · Shuffle`}
                </Badge>
                <motion.h2
                  className="mt-5 text-xl font-semibold leading-8"
                  layoutId={topicSource === 'daily' ? 'practice-topic-question' : undefined}
                >
                  {topic.text}
                </motion.h2>
                <p className="mt-4 text-sm leading-6 text-text-muted">
                  You’ll have a short research window, then one timed recording. Your recording stays on this device.
                </p>
                <Button className="mt-6 w-full" onClick={() => setStage('research')}>Begin research</Button>
              </Card>
            )}

            {stage === 'research' && (
              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-semibold">Research and plan</h2>
                <p className="mt-2 text-text-muted">{topic.text}</p>
                <Select
                  id="research-duration"
                  label="Research time"
                  className="mt-5"
                  value={researchMinutes}
                  onChange={(event) => setResearchMinutes(Number(event.target.value))}
                >
                  {researchDurations.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </Select>
                <p className="mt-5 rounded-lg border border-border bg-bg py-5 text-center font-mono text-4xl font-bold tabular-nums" aria-live="polite">
                  {formatTime(remainingSeconds)}
                </p>

                <form className="mt-5" onSubmit={addNote}>
                  <label className="block text-sm font-semibold" htmlFor="scratch-note">
                    Scratchpad ({notes.length}/{noteLimit} notes)
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      className="min-h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-bg px-3.5 py-2.5"
                      id="scratch-note"
                      maxLength={noteCharacterLimit}
                      placeholder="One short point to remember"
                      value={noteDraft}
                      onChange={(event) => {
                        setNoteDraft(event.target.value);
                        setNoteError('');
                      }}
                    />
                    <Button variant="secondary" type="submit">Add note</Button>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">
                    Maximum {noteCharacterLimit} characters per note.
                  </p>
                  {noteError && <Alert className="mt-3" title="Check your note">{noteError}</Alert>}
                  {notes.length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {notes.map((note, index) => (
                        <li
                          className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-raised px-3 py-2"
                          key={`${index}-${note}`}
                        >
                          <span className="break-words">{note}</span>
                          <button
                            className="min-h-11 shrink-0 text-sm text-text-muted underline"
                            type="button"
                            onClick={() => removeNote(index)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </form>

                <Button className="mt-6 w-full" onClick={() => setStage('speaking')}>Skip research</Button>
              </Card>
            )}

            {stage === 'speaking' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:items-start lg:justify-center lg:gap-8 xl:grid-cols-[minmax(0,760px)_minmax(320px,360px)]">
                <Card className="min-w-0 p-3 sm:p-5">
                  <p className="section-label">Camera preview</p>
                  <div className="mt-3 h-[min(58vh,560px)] min-h-[280px] overflow-hidden rounded-lg border-[1.5px] border-ink bg-paper-deep lg:h-[560px]">
                    <video
                      aria-label="Live camera preview"
                      autoPlay
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                      ref={videoRef}
                    />
                  </div>
                  {cameraStatus === 'requesting' && (
                    <p className="mt-3 text-sm text-muted" role="status">
                      Requesting camera and microphone access...
                    </p>
                  )}
                </Card>

                <Card className="min-w-0 p-4 sm:p-6 lg:sticky lg:top-[88px]">
                  <p className="section-label">{trackLabel} · Speaking round</p>
                  <h2 className="mt-3 font-display text-xl font-semibold italic leading-7">{topic.text}</h2>
                  <p className="mt-4 text-sm leading-6 text-muted">
                    {isPaused
                      ? 'Recording and timer are paused. Your camera preview remains live.'
                      : isRecording
                        ? 'Your notes are hidden while you speak.'
                        : 'Your notes will be hidden once recording starts.'}
                  </p>

                  {cameraError && (
                    <Alert className="mt-4" title="Camera unavailable" action={<Button variant="secondary" onClick={() => setCameraRetry((current) => current + 1)}>Retry camera</Button>}>
                      {cameraError}
                    </Alert>
                  )}

                  {!isRecording && !isStartingRecording && (
                    <>
                      <Select
                        id="speaking-duration"
                        label="Speaking time (maximum 5 minutes)"
                        className="mt-5"
                        value={speakingSeconds}
                        onChange={(event) => setSpeakingSeconds(Number(event.target.value))}
                      >
                        {speakingDurations.map((seconds) => (
                          <option key={seconds} value={seconds}>
                            {seconds < 120 ? `${seconds} seconds` : `${seconds / 60} minutes`}
                          </option>
                        ))}
                      </Select>
                      {take1 && (
                        <p className="mt-2 text-sm text-muted">
                          Keep the same duration for an easier comparison, or choose another.
                        </p>
                      )}
                      <Button className="mt-5 w-full" disabled={cameraStatus !== 'ready'} onClick={startRecording}>
                        Start recording
                      </Button>
                    </>
                  )}

                  {isStartingRecording && (
                    <p className="mt-5 text-center text-muted" role="status">
                      Starting recording...
                    </p>
                  )}

                  {isRecording && (
                    <div className="mt-5">
                      <p
                        className={`text-center font-display text-[84px] font-medium leading-none tabular-nums lg:text-[104px] ${
                          !isPaused && remainingSeconds <= 10 ? 'text-accent' : 'text-ink'
                        }`}
                        aria-live="off"
                      >
                        {formatTime(remainingSeconds)}
                      </p>
                      <div
                        className="mt-4 h-1 overflow-hidden bg-paper-deep"
                        role="progressbar"
                        aria-label="Recording progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(recordingProgress)}
                      >
                        <div
                          className={`h-full transition-[width] duration-200 ${!isPaused && remainingSeconds <= 10 ? 'bg-accent' : 'bg-ink'}`}
                          style={{ width: `${recordingProgress}%` }}
                        />
                      </div>
                      <p className="mt-2 text-center text-sm text-muted">
                        {formatTime(Math.max(0, speakingSeconds - remainingSeconds))} elapsed
                        {' / '}
                        {formatTime(speakingSeconds)}
                      </p>
                      {!isPaused && remainingSeconds <= 10 && (
                        <p className="mt-2 text-center font-semibold text-accent">
                          Wrap up your final thought.
                        </p>
                      )}
                      <p className="mt-3 text-center text-sm text-muted">
                        {isPaused ? 'Paused · timer stopped' : 'Your notes are hidden while you speak.'}
                      </p>
                      <div className="sticky bottom-2 mt-4 grid gap-3 bg-paper py-2 sm:grid-cols-2 lg:static lg:py-0">
                        <Button
                          variant="secondary"
                          disabled={isFinishingRecording}
                          onClick={toggleRecordingPause}
                        >
                          {isPaused ? 'Resume recording' : 'Pause recording'}
                        </Button>
                        <Button
                          disabled={isFinishingRecording}
                          onClick={finishRecording}
                        >
                          {isFinishingRecording ? 'Saving recording...' : 'Stop & review'}
                        </Button>
                      </div>
                    </div>
                  )}

                  {mediaError && <Alert className="mt-3" title="Recording error">{mediaError}</Alert>}
                </Card>
              </div>
            )}

            {stage === 'review' && take1 && (
              <Card className="p-5 sm:p-6">
                <h2 className="text-xl font-semibold">Review your recording</h2>
                {notes.length > 0 && (
                  <div className="mt-4">
                    <h3 className="font-semibold">Your research notes</h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-text-muted">
                      {notes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
                    </ul>
                  </div>
                )}
                <div className="mt-5 space-y-5">
                  <div>
                    <h3 className="font-semibold">Take 1 · {blobSize(take1.blob)}</h3>
                    <video className="mt-2 w-full rounded-lg border-[1.5px] border-ink bg-ink" controls playsInline src={take1.url} />
                  </div>
                  {take2 && (
                    <div>
                      <h3 className="font-semibold">Take 2 · {blobSize(take2.blob)}</h3>
                      <video className="mt-2 w-full rounded-lg border-[1.5px] border-ink bg-ink" controls playsInline src={take2.url} />
                    </div>
                  )}
                </div>
                <fieldset className="mt-5 space-y-2">
                  <legend className="font-semibold">Choose which take to submit</legend>
                  <label className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 text-text">
                    <input
                      type="radio"
                      name="selected-take"
                      checked={selectedTakeNumber === 1}
                      disabled={isUploadingAttempt || Boolean(pendingUpload)}
                      onChange={() => setSelectedTakeNumber(1)}
                    />
                    Take 1
                  </label>
                  {take2 && (
                    <label className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 text-text">
                      <input
                        type="radio"
                        name="selected-take"
                        checked={selectedTakeNumber === 2}
                        disabled={isUploadingAttempt || Boolean(pendingUpload)}
                        onChange={() => setSelectedTakeNumber(2)}
                      />
                      Take 2
                    </label>
                  )}
                </fieldset>
                {uploadStatus === 'signing' && (
                  <div className="mt-4"><Spinner label="Preparing your secure upload" /></div>
                )}
                {uploadStatus === 'uploading' && (
                  <div className="mt-4">
                    <p className="text-sm text-text-muted">Uploading video: {uploadProgress}%</p>
                    <progress
                      className="mt-2 w-full accent-accent"
                      max="100"
                      value={uploadProgress}
                    />
                  </div>
                )}
                {uploadStatus === 'creating' && (
                  <div className="mt-4"><Spinner label="Saving your attempt" /></div>
                )}
                {uploadError && (
                  <Alert className="mt-4" title="Upload could not be completed">
                    {uploadError} {pendingUpload ? 'The video is already uploaded; retry will only save the attempt.' : 'You can retry the upload.'}
                  </Alert>
                )}
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {!take2 && (
                    <Button
                      variant="secondary"
                      onClick={() => setStage('speaking')}
                      disabled={isUploadingAttempt || Boolean(pendingUpload)}
                    >
                      Take 2
                    </Button>
                  )}
                  <Button
                    onClick={continueWithSelectedTake}
                    disabled={isUploadingAttempt}
                  >
                    {uploadStatus === 'signing' && 'Preparing upload...'}
                    {uploadStatus === 'uploading' && `Uploading ${uploadProgress}%`}
                    {uploadStatus === 'creating' && 'Saving attempt...'}
                    {uploadStatus === 'error' && (pendingUpload ? 'Retry save' : 'Retry upload')}
                    {!['signing', 'uploading', 'creating', 'error'].includes(uploadStatus) && 'Continue'}
                  </Button>
                </div>
              </Card>
            )}

            {stage === 'complete' && (
              <Card className="p-5 sm:p-6">
                <Badge tone="success">Practice complete</Badge>
                <h2 className="mt-4 text-xl font-semibold">Recording saved</h2>
                <p className="mt-2 text-text-muted">
                  Your selected recording was uploaded securely and your attempt was saved.
                </p>
                <Button
                  className="mt-5 w-full"
                  onClick={onBack}
                  variant="secondary"
                >
                  Back to topic
                </Button>
              </Card>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
