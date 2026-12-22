import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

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

export default function Practice() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const track = searchParams.get('track') || 'placement_hr';
  const [tracks, setTracks] = useState([]);
  const [topic, setTopic] = useState(null);
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('topic');
  const [researchMinutes, setResearchMinutes] = useState(5);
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
  const [createdAttempt, setCreatedAttempt] = useState(null);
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
    let active = true;

    async function loadPracticeData() {
      setLoading(true);
      setError('');

      try {
        const [tracksResponse, topicResponse] = await Promise.all([
          fetch(`${apiBaseUrl}/api/v1/topics/tracks`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(
            `${apiBaseUrl}/api/v1/topics/today?track=${encodeURIComponent(track)}`,
            { headers: { Authorization: `Bearer ${token}` } },
          ),
        ]);
        const [tracksPayload, topicPayload] = await Promise.all([
          tracksResponse.json(),
          topicResponse.json(),
        ]);

        if (!tracksResponse.ok) {
          throw new Error(tracksPayload.message || 'Unable to load tracks.');
        }
        if (!topicResponse.ok) {
          throw new Error(topicPayload.message || 'Unable to load today’s topic.');
        }

        if (active) {
          setTracks(tracksPayload.tracks);
          setTopic(topicPayload.topic);
          setDate(topicPayload.date);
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
  }, [token, track]);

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

      setCreatedAttempt(result.attempt);
      setUploadStatus('success');
      finishSession();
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

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6">
      <section className="mx-auto w-full max-w-2xl">
        <Link className="text-sm font-medium text-indigo-300 hover:text-indigo-200" to="/prep">
          ← Back to daily prep
        </Link>

        <header className="mt-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
            Practice session
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Your daily speaking practice</h1>
          <ol className="mt-5 grid grid-cols-5 gap-1 text-center text-xs text-slate-400 sm:gap-2 sm:text-sm">
            {['Topic', 'Research', 'Speak', 'Review', 'Done'].map((label, index) => (
              <li
                className={`rounded-md px-1 py-2 ${
                  index <= activeStageIndex
                    ? 'bg-indigo-600/30 font-semibold text-indigo-200'
                    : 'bg-slate-900'
                }`}
                key={label}
              >
                {label}
              </li>
            ))}
          </ol>
        </header>

        {loading && <p className="mt-8 text-slate-300">Loading today’s topic...</p>}
        {error && (
          <p className="mt-8 rounded-lg border border-red-500/50 bg-red-950/40 p-4 text-red-200" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && topic && (
          <div className="mt-6 space-y-5">
            {stage === 'topic' && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <p className="text-sm text-indigo-200">
                  {trackLabel} · IST date: {date}
                </p>
                <h2 className="mt-3 text-xl font-semibold leading-relaxed">{topic.text}</h2>
                <p className="mt-4 text-sm text-slate-300">
                  You’ll have a short research window, then one timed recording. Your recording stays on this device.
                </p>
                <button
                  className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500"
                  type="button"
                  onClick={() => setStage('research')}
                >
                  Begin research
                </button>
              </section>
            )}

            {stage === 'research' && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <h2 className="text-xl font-semibold">Research and plan</h2>
                <p className="mt-2 text-slate-300">{topic.text}</p>
                <label className="mt-5 block text-sm font-semibold" htmlFor="research-duration">
                  Research time
                </label>
                <select
                  className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3"
                  id="research-duration"
                  value={researchMinutes}
                  onChange={(event) => setResearchMinutes(Number(event.target.value))}
                >
                  {researchDurations.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </select>
                <p className="mt-4 font-mono text-4xl font-bold tabular-nums" aria-live="polite">
                  {formatTime(remainingSeconds)}
                </p>

                <form className="mt-5" onSubmit={addNote}>
                  <label className="block text-sm font-semibold" htmlFor="scratch-note">
                    Scratchpad ({notes.length}/{noteLimit} notes)
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-3"
                      id="scratch-note"
                      maxLength={noteCharacterLimit}
                      placeholder="One short point to remember"
                      value={noteDraft}
                      onChange={(event) => {
                        setNoteDraft(event.target.value);
                        setNoteError('');
                      }}
                    />
                    <button
                      className="rounded-lg border border-slate-500 px-4 py-3 font-semibold hover:bg-slate-800"
                      type="submit"
                    >
                      Add note
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Maximum {noteCharacterLimit} characters per note.
                  </p>
                  {noteError && <p className="mt-2 text-sm text-red-300" role="alert">{noteError}</p>}
                  {notes.length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {notes.map((note, index) => (
                        <li
                          className="flex items-start justify-between gap-3 rounded-lg bg-slate-800 px-3 py-2"
                          key={`${index}-${note}`}
                        >
                          <span className="break-words">{note}</span>
                          <button
                            className="shrink-0 text-sm text-slate-300 underline"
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

                <button
                  className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500"
                  type="button"
                  onClick={() => setStage('speaking')}
                >
                  Skip research
                </button>
              </section>
            )}

            {stage === 'speaking' && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <h2 className="text-xl font-semibold">
                  {isRecording
                    ? `${take1 ? 'Take 2' : 'Take 1'} ${isPaused ? 'paused' : 'in progress'}`
                    : 'Get ready to speak'}
                </h2>
                <p className="mt-2 text-slate-300">
                  {isPaused
                    ? 'Recording and timer are paused. Your camera preview remains live.'
                    : isRecording
                      ? 'Your notes are hidden while you speak.'
                      : 'Your notes will be hidden once recording starts.'}
                </p>
                <div className="mt-4 overflow-hidden rounded-lg bg-black">
                  <video
                    aria-label="Live camera preview"
                    autoPlay
                    className="aspect-video w-full object-contain"
                    muted
                    playsInline
                    ref={videoRef}
                  />
                </div>

                {cameraStatus === 'requesting' && (
                  <p className="mt-3 text-sm text-slate-300" role="status">
                    Requesting camera and microphone access...
                  </p>
                )}
                {cameraError && (
                  <div className="mt-3" role="alert">
                    <p className="text-sm text-red-300">{cameraError}</p>
                    <button
                      className="mt-2 rounded-lg border border-slate-500 px-3 py-2 text-sm font-semibold hover:bg-slate-800"
                      type="button"
                      onClick={() => setCameraRetry((current) => current + 1)}
                    >
                      Retry camera
                    </button>
                  </div>
                )}

                {!isRecording && !isStartingRecording && (
                  <>
                    <label className="mt-5 block text-sm font-semibold" htmlFor="speaking-duration">
                      Speaking time (maximum 5 minutes)
                    </label>
                    <select
                      className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3"
                      id="speaking-duration"
                      value={speakingSeconds}
                      onChange={(event) => setSpeakingSeconds(Number(event.target.value))}
                    >
                      {speakingDurations.map((seconds) => (
                        <option key={seconds} value={seconds}>
                          {seconds < 120 ? `${seconds} seconds` : `${seconds / 60} minutes`}
                        </option>
                      ))}
                    </select>
                    {take1 && (
                      <p className="mt-2 text-sm text-slate-400">
                        Keep the same duration for an easier comparison, or choose another.
                      </p>
                    )}
                    <button
                      className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={cameraStatus !== 'ready'}
                      type="button"
                      onClick={startRecording}
                    >
                      Start recording
                    </button>
                  </>
                )}

                {isStartingRecording && (
                  <p className="mt-5 text-center text-slate-300" role="status">
                    Starting recording...
                  </p>
                )}

                {isRecording && (
                  <div className="mt-5">
                    <p
                      className={`text-center font-mono text-5xl font-bold tabular-nums ${
                        !isPaused && remainingSeconds <= 10 ? 'text-amber-300' : ''
                      }`}
                      aria-live="off"
                    >
                      {formatTime(remainingSeconds)}
                    </p>
                    <div
                      className="mt-4 h-3 overflow-hidden rounded-full bg-slate-700"
                      role="progressbar"
                      aria-label="Recording progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(recordingProgress)}
                    >
                      <div
                        className="h-full rounded-full bg-indigo-400 transition-[width] duration-100"
                        style={{ width: `${recordingProgress}%` }}
                      />
                    </div>
                    <p className="mt-2 text-center text-sm text-slate-300">
                      {formatTime(Math.max(0, speakingSeconds - remainingSeconds))} elapsed
                      {' / '}
                      {formatTime(speakingSeconds)}
                    </p>
                    {!isPaused && remainingSeconds <= 10 && (
                      <p className="mt-2 text-center font-semibold text-amber-300">
                        Wrap up your final thought.
                      </p>
                    )}
                    <p className="mt-3 text-center text-sm text-slate-300">
                      {isPaused ? 'Paused · timer stopped' : 'Recording · 350 kbps target video bitrate'}
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <button
                        className="rounded-lg border border-slate-500 px-4 py-3 font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isFinishingRecording}
                        type="button"
                        onClick={toggleRecordingPause}
                      >
                        {isPaused ? 'Resume recording' : 'Pause recording'}
                      </button>
                      <button
                        className="rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isFinishingRecording}
                        type="button"
                        onClick={finishRecording}
                      >
                        {isFinishingRecording ? 'Saving recording...' : 'Finish & review'}
                      </button>
                    </div>
                  </div>
                )}

                {mediaError && <p className="mt-3 text-sm text-red-300" role="alert">{mediaError}</p>}
              </section>
            )}

            {stage === 'review' && take1 && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <h2 className="text-xl font-semibold">Review your recording</h2>
                {notes.length > 0 && (
                  <div className="mt-4">
                    <h3 className="font-semibold">Your research notes</h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-slate-300">
                      {notes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
                    </ul>
                  </div>
                )}
                <div className="mt-5 space-y-5">
                  <div>
                    <h3 className="font-semibold">Take 1 · {blobSize(take1.blob)}</h3>
                    <video className="mt-2 w-full rounded-lg bg-black" controls playsInline src={take1.url} />
                  </div>
                  {take2 && (
                    <div>
                      <h3 className="font-semibold">Take 2 · {blobSize(take2.blob)}</h3>
                      <video className="mt-2 w-full rounded-lg bg-black" controls playsInline src={take2.url} />
                    </div>
                  )}
                </div>
                <fieldset className="mt-5 space-y-2">
                  <legend className="font-semibold">Choose which take to submit</legend>
                  <label className="flex items-center gap-2 text-slate-200">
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
                    <label className="flex items-center gap-2 text-slate-200">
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
                  <p className="mt-4 text-sm text-slate-300">Preparing your secure upload...</p>
                )}
                {uploadStatus === 'uploading' && (
                  <div className="mt-4">
                    <p className="text-sm text-slate-300">Uploading video: {uploadProgress}%</p>
                    <progress
                      className="mt-2 w-full accent-indigo-500"
                      max="100"
                      value={uploadProgress}
                    />
                  </div>
                )}
                {uploadStatus === 'creating' && (
                  <p className="mt-4 text-sm text-slate-300">Saving your attempt...</p>
                )}
                {uploadError && (
                  <p className="mt-4 text-sm text-red-300" role="alert">
                    {uploadError}{' '}
                    {pendingUpload
                      ? 'The video is already uploaded; retry will only save the attempt.'
                      : 'You can retry the upload.'}
                  </p>
                )}
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {!take2 && (
                    <button
                      className="rounded-lg border border-slate-500 px-4 py-3 font-semibold hover:bg-slate-800"
                      type="button"
                      onClick={() => setStage('speaking')}
                      disabled={isUploadingAttempt || Boolean(pendingUpload)}
                    >
                      Take 2
                    </button>
                  )}
                  <button
                    className="rounded-lg bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                    type="button"
                    onClick={continueWithSelectedTake}
                    disabled={isUploadingAttempt}
                  >
                    {uploadStatus === 'signing' && 'Preparing upload...'}
                    {uploadStatus === 'uploading' && `Uploading ${uploadProgress}%`}
                    {uploadStatus === 'creating' && 'Saving attempt...'}
                    {uploadStatus === 'error' && (pendingUpload ? 'Retry save' : 'Retry upload')}
                    {!['signing', 'uploading', 'creating', 'error'].includes(uploadStatus) && 'Continue'}
                  </button>
                </div>
              </section>
            )}

            {stage === 'complete' && (
              <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <h2 className="text-xl font-semibold">Practice complete</h2>
                <p className="mt-2 text-slate-300">
                  Your selected recording was uploaded securely and your attempt was saved.
                </p>
                {createdAttempt && (
                  <p className="mt-2 text-sm text-slate-400">
                    Status: {createdAttempt.status} · Date: {createdAttempt.istDate}
                  </p>
                )}
                <Link
                  className="mt-5 inline-flex w-full justify-center rounded-lg border border-slate-500 px-4 py-3 font-semibold hover:bg-slate-800"
                  to="/prep"
                >
                  Back to daily prep
                </Link>
              </section>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
