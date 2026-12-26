import Attempt from '../models/Attempt.js';
import Topic from '../models/Topic.js';
import { selectShuffleTopic } from '../services/topicSelectionService.js';
import { getIstDateString } from '../utils/istDate.js';

const TRACKS = [
  { id: 'placement_hr', label: 'Placement HR' },
  { id: 'tech_60s', label: 'Tech 60 Seconds' },
  { id: 'abstract', label: 'Abstract' },
  { id: 'research', label: 'Research & Opinion' },
];

function getUtcDayIndex(istDate) {
  const [year, month, day] = istDate.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export async function getTodayTopic(request, response, next) {
  const { track } = request.validated.query;

  try {
    const istDate = getIstDateString();
    const dayIndex = getUtcDayIndex(istDate);
    const topics = await Topic.find({ track, isActive: true }).sort({
      createdAt: 1,
      _id: 1,
    });

    if (topics.length === 0) {
      return response.status(404).json({
        message: 'No active topics are available for this track.',
      });
    }

    const topic = topics[dayIndex % topics.length];

    return response.status(200).json({
      date: istDate,
      track,
      topic: {
        id: topic.id,
        text: topic.text,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getShuffleTopic(request, response, next) {
  const { track, excludeIds = [] } = request.validated.query;

  try {
    const topics = await Topic.find({ track, isActive: true })
      .select('_id text')
      .lean();

    if (topics.length === 0) {
      return response.status(404).json({
        message: 'No active topics are available for this track.',
      });
    }

    const spokenTopics = await Attempt.aggregate([
      {
        $match: {
          user: request.user._id,
          track,
          topicId: { $in: topics.map((topic) => topic._id) },
          pendingDeletion: { $ne: true },
        },
      },
      {
        $group: {
          _id: '$topicId',
          lastSpokenAt: { $max: '$createdAt' },
        },
      },
      {
        $project: {
          _id: 0,
          topicId: '$_id',
          lastSpokenAt: 1,
        },
      },
    ]);

    const selection = selectShuffleTopic({
      topics,
      spokenTopics,
      excludeIds,
    });

    if (!selection) {
      return response.status(404).json({
        message: 'No eligible topics are available for this track.',
      });
    }

    return response.status(200).json({
      track,
      topic: {
        id: String(selection.topic._id),
        text: selection.topic.text,
      },
      exhausted: selection.exhausted,
    });
  } catch (error) {
    return next(error);
  }
}

export function getTracks(request, response) {
  response.status(200).json({ tracks: TRACKS });
}
