import Attempt from '../models/Attempt.js';
import Topic from '../models/Topic.js';
import { createPrivateVideoUrl } from '../services/cloudinaryDeliveryService.js';
import { isCloudinaryPublicIdOwnedByUser } from '../services/attemptService.js';
import { getIstDateString } from '../utils/istDate.js';

function toAttemptResponse(attempt) {
  return {
    id: attempt.id,
    track: attempt.track,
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
    createdAt: attempt.createdAt,
  };
}

export async function createAttempt(request, response, next) {
  const {
    track,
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

    return response.status(201).json({
      attempt: toAttemptResponse(attempt),
    });
  } catch (error) {
    if (error.code === 11000) {
      try {
        const existingAttempt = await Attempt.findOne({ cloudinaryPublicId });
        if (existingAttempt && existingAttempt.user.toString() === request.user.id) {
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
    if (!attempt || attempt.user.toString() !== request.user.id) {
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
