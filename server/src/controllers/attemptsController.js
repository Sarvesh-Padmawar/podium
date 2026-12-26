import Attempt from '../models/Attempt.js';
import Topic from '../models/Topic.js';
import { createPrivateVideoUrl } from '../services/cloudinaryDeliveryService.js';
import { deletePrivateVideo } from '../services/cloudinaryDeletionService.js';
import { analyzeAttemptVideo } from '../services/attemptAnalysisService.js';
import { consumeAnalysisRateLimit } from '../middleware/analysisRateLimit.js';
import { isCloudinaryPublicIdOwnedByUser } from '../services/attemptService.js';
import { recomputeCoachingProfile } from '../services/coachingProfileService.js';
import { recomputeStreak } from '../services/streakService.js';
import { getIstDateString } from '../utils/istDate.js';
import { buildCoachingHistory } from '../services/coachingHistory.js';

function toAttemptResponse(attempt) {
  return {
    id: attempt.id,
    track: attempt.track,
    topicSource: attempt.topicSource,
    takeNumber: attempt.takeNumber,
    topicId: attempt.topicId,
    topicText: attempt.topicText,
    istDate: attempt.istDate,
    notes: attempt.notes,
    speakingDurationSec: attempt.speakingDurationSec,
    cloudinaryPublicId: attempt.cloudinaryPublicId,
    bytes: attempt.bytes,
    mimeType: attempt.mimeType,
    status: attempt.status,
    pendingDeletion: attempt.pendingDeletion,
    transcript: attempt.transcript,
    metrics: attempt.metrics,
    scorecard: attempt.scorecard,
    geminiUsage: attempt.geminiUsage,
    analysisError: attempt.analysisError,
    analysisStartedAt: attempt.analysisStartedAt,
    analyzedAt: attempt.analyzedAt,
    createdAt: attempt.createdAt,
  };
}

export async function createAttempt(request, response, next) {
  const {
    track,
    topicSource,
    takeNumber,
    topicId,
    notes,
    speakingDurationSec,
    cloudinaryPublicId,
    bytes,
    mimeType,
  } = request.body;

  if (!isCloudinaryPublicIdOwnedByUser(cloudinaryPublicId, request.user.id)) {
    return response.status(403).json({
      message: 'The uploaded video does not belong to your account.',
    });
  }

  try {
    const existingAttempt = await Attempt.findOne({ cloudinaryPublicId });
    if (existingAttempt) {
      if (existingAttempt.user.toString() !== request.user.id) {
        return response.status(409).json({
          message: 'This uploaded video is already attached to another attempt.',
        });
      }
      if (existingAttempt.pendingDeletion) {
        return response.status(409).json({
          message: 'This attempt is pending deletion.',
        });
      }

      await recomputeStreak(request.user._id);
      return response.status(200).json({
        attempt: toAttemptResponse(existingAttempt),
      });
    }

    const topic = await Topic.findById(topicId);
    if (!topic || topic.track !== track) {
      return response.status(400).json({
        message: 'The selected topic is no longer available.',
      });
    }

    const attempt = await Attempt.create({
      user: request.user._id,
      track,
      topicSource,
      takeNumber,
      topicId: topic._id,
      topicText: topic.text,
      istDate: getIstDateString(),
      notes,
      speakingDurationSec,
      cloudinaryPublicId,
      bytes,
      mimeType,
    });

    await recomputeStreak(request.user._id);
    return response.status(201).json({
      attempt: toAttemptResponse(attempt),
    });
  } catch (error) {
    if (error.code === 11000) {
      try {
        const existingAttempt = await Attempt.findOne({ cloudinaryPublicId });
        if (existingAttempt && existingAttempt.user.toString() === request.user.id) {
          if (existingAttempt.pendingDeletion) {
            return response.status(409).json({
              message: 'This attempt is pending deletion.',
            });
          }
          await recomputeStreak(request.user._id);
          return response.status(200).json({
            attempt: toAttemptResponse(existingAttempt),
          });
        }
        if (existingAttempt) {
          return response.status(409).json({
            message: 'This uploaded video is already attached to another attempt.',
          });
        }
      } catch (lookupError) {
        return next(lookupError);
      }
    }

    return next(error);
  }
}

export async function getAttemptVideoUrl(request, response, next) {
  try {
    const attempt = await Attempt.findById(request.validated.params.id);
    if (
      !attempt
      || attempt.user.toString() !== request.user.id
      || attempt.pendingDeletion
    ) {
      return response.status(404).json({ message: 'Attempt not found.' });
    }

    const videoUrl = createPrivateVideoUrl(
      attempt.cloudinaryPublicId,
      attempt.mimeType,
    );
    return response.status(200).json(videoUrl);
  } catch (error) {
    return next(error);
  }
}

export async function getAttempt(request, response, next) {
  try {
    const attempt = await Attempt.findOne({
      _id: request.validated.params.id,
      user: request.user._id,
      pendingDeletion: { $ne: true },
    });
    if (!attempt) {
      return response.status(404).json({ message: 'Attempt not found.' });
    }

    return response.status(200).json({ attempt: toAttemptResponse(attempt) });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAttempt(request, response, next) {
  try {
    const attemptFilter = {
      _id: request.validated.params.id,
      user: request.user._id,
      status: { $ne: 'analyzing' },
    };
    const attempt = await Attempt.findOneAndUpdate(
      attemptFilter,
      { $set: { pendingDeletion: true } },
      { returnDocument: 'after' },
    );

    if (!attempt) {
      const existingAttempt = await Attempt.findOne({
        _id: request.validated.params.id,
        user: request.user._id,
      }).select('status');
      if (!existingAttempt) {
        return response.status(404).json({ message: 'Attempt not found.' });
      }
      return response.status(409).json({
        message: 'An attempt cannot be deleted while it is being analyzed.',
      });
    }

    try {
      await deletePrivateVideo(attempt.cloudinaryPublicId);
    } catch (error) {
      console.error('Attempt media deletion failed:', {
        errorName: error?.name || 'Error',
        statusCode: Number(error?.statusCode) || null,
      });
      const deletionError = new Error(
        'Unable to delete the video; the attempt remains pending deletion.',
        { cause: error },
      );
      deletionError.statusCode = Number(error?.statusCode) || 502;
      return next(deletionError);
    }

    await recomputeStreak(request.user._id);
    await recomputeCoachingProfile(request.user._id);

    const deletion = await Attempt.deleteOne({
      _id: request.validated.params.id,
      user: request.user._id,
      pendingDeletion: true,
    });
    if (deletion.deletedCount !== 1) {
      return response.status(404).json({ message: 'Attempt not found.' });
    }

    return response.status(200).json({ message: 'Attempt deleted.' });
  } catch (error) {
    return next(error);
  }
}

export function getAnalysisFailureMessage(error) {
  const status = Number(error?.status ?? error?.statusCode);
  if (status === 401 || status === 403) {
    return 'Gemini rejected the API key or project access. Verify the key and enable Gemini API access for its project.';
  }
  if (status === 400) {
    return 'Gemini rejected the analysis request. Check the model, video format, and structured-output schema.';
  }
  if (status === 404) {
    return 'The configured Gemini model or API endpoint is unavailable to this project.';
  }
  if (status === 429) {
    return 'Gemini quota or rate limit reached. Check this project quota, then retry.';
  }
  if (status >= 500) {
    return 'Gemini is temporarily unavailable. Please retry in a few minutes.';
  }

  const knownMessages = [
    'Gemini is not configured.',
    'Gemini returned invalid JSON twice:',
    'Gemini video processing timed out.',
    'Gemini could not process the uploaded video.',
    'Gemini did not return a usable uploaded video reference.',
    'Gemini returned an empty response.',
    'The saved video could not be downloaded for analysis.',
    'The video is too large to analyze.',
  ];
  const message = error?.message || '';
  const knownMessage = knownMessages.find((prefix) => message.startsWith(prefix));
  if (knownMessage) {
    return message.slice(0, 500);
  }
  if (error?.analysisStage) {
    return `Gemini ${error.analysisStage} failed without an HTTP response. Check the server log, then retry.`;
  }
  return 'Analysis could not be completed because of a temporary service error. Please retry.';
}

export async function analyzeAttempt(request, response, next) {
  const attemptFilter = {
    _id: request.validated.params.id,
    user: request.user._id,
  };

  try {
    const attempt = await Attempt.findOne(attemptFilter);
    if (!attempt) {
      return response.status(404).json({ message: 'Attempt not found.' });
    }
    if (attempt.pendingDeletion) {
      return response.status(409).json({
        message: 'This attempt is pending deletion.',
      });
    }
    if (attempt.status === 'analyzed') {
      return response.status(200).json({ attempt: toAttemptResponse(attempt) });
    }
    const staleAnalysisBefore = new Date(Date.now() - 10 * 60 * 1000);
    const isStaleAnalysis = attempt.status === 'analyzing'
      && (!attempt.analysisStartedAt || attempt.analysisStartedAt < staleAnalysisBefore);
    if (attempt.status === 'analyzing' && !isStaleAnalysis) {
      return response.status(409).json({
        message: 'This attempt is already being analyzed.',
      });
    }

    const retryAfterSeconds = consumeAnalysisRateLimit(request.user.id);
    if (retryAfterSeconds > 0) {
      response.set('Retry-After', String(retryAfterSeconds));
      return response.status(429).json({
        message: `Analysis limit reached. Try again in ${retryAfterSeconds} seconds.`,
      });
    }

    const claimedAttempt = await Attempt.findOneAndUpdate(
      {
        ...attemptFilter,
        pendingDeletion: { $ne: true },
        $or: [
          { status: { $in: ['uploaded', 'failed'] } },
          {
            status: 'analyzing',
            analysisStartedAt: { $lt: staleAnalysisBefore },
          },
          { status: 'analyzing', analysisStartedAt: { $exists: false } },
        ],
      },
      {
        $set: {
          status: 'analyzing',
          analysisError: null,
          analysisStartedAt: new Date(),
        },
        $unset: {
          transcript: 1,
          metrics: 1,
          scorecard: 1,
          geminiUsage: 1,
          analyzedAt: 1,
        },
      },
      { returnDocument: 'after' },
    );
    if (!claimedAttempt) {
      return response.status(409).json({
        message: 'This attempt is already being analyzed. Refresh to see its status.',
      });
    }

    try {
      const historyBlock = await buildCoachingHistory({
        userId: request.user._id,
        track: claimedAttempt.track,
        currentAttempt: claimedAttempt,
      });
      const { transcript, metrics, scorecard, geminiUsage } = await analyzeAttemptVideo(
        claimedAttempt,
        historyBlock,
      );
      const analyzedAttempt = await Attempt.findOneAndUpdate(
        { ...attemptFilter, status: 'analyzing' },
        {
          $set: {
            status: 'analyzed',
            transcript,
            metrics,
            scorecard,
            geminiUsage,
            analysisError: null,
            analyzedAt: new Date(),
          },
        },
        { returnDocument: 'after' },
      );
      await recomputeCoachingProfile(request.user._id);

      return response.status(200).json({
        attempt: toAttemptResponse(analyzedAttempt),
      });
    } catch (analysisError) {
      const message = getAnalysisFailureMessage(analysisError);
      console.error('Attempt analysis failed:', {
        errorName: analysisError?.name || 'Error',
        stage: analysisError?.analysisStage || 'video download or orchestration',
        upstreamStatus: Number(analysisError?.status ?? analysisError?.statusCode) || null,
      });
      const failedAttempt = await Attempt.findOneAndUpdate(
        { ...attemptFilter, status: 'analyzing' },
        {
          $set: { status: 'failed', analysisError: message },
        },
        { returnDocument: 'after' },
      );

      if (!failedAttempt) {
        throw new Error('Analysis failed and the attempt status could not be updated.');
      }

      return response.status(502).json({
        message,
        attempt: toAttemptResponse(failedAttempt),
      });
    }
  } catch (error) {
    return next(error);
  }
}
