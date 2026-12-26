import { Router } from 'express';
import { z } from 'zod';
import {
  analyzeAttempt,
  createAttempt,
  deleteAttempt,
  getAttempt,
  getAttemptVideoUrl,
} from '../controllers/attemptsController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireHandle } from '../middleware/requireHandle.js';
import { validateRequest } from '../middleware/validateRequest.js';

const attemptBodySchema = z
  .object({
    track: z.enum(['placement_hr', 'tech_60s', 'abstract', 'research']),
    topicSource: z.enum(['daily', 'shuffle']).default('daily'),
    takeNumber: z.number().int().min(1).max(2),
    topicId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid topic id'),
    notes: z.array(z.string().trim().min(1).max(120)).max(4),
    speakingDurationSec: z.number().int().min(1).max(3600),
    cloudinaryPublicId: z.string().trim().min(1).max(500),
    bytes: z.number().int().min(1),
    mimeType: z.string().regex(/^video\/(?:webm|mp4)(?:;.*)?$/i),
  })
  .strict();

const attemptParamsSchema = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid attempt id'),
  })
  .strict();

const router = Router();

router.post(
  '/',
  requireAuth,
  requireHandle,
  validateRequest(attemptBodySchema),
  createAttempt,
);
router.get(
  '/:id',
  requireAuth,
  requireHandle,
  validateRequest(attemptParamsSchema, 'params'),
  getAttempt,
);
router.post(
  '/:id/analyze',
  requireAuth,
  requireHandle,
  validateRequest(attemptParamsSchema, 'params'),
  analyzeAttempt,
);
router.get(
  '/:id/video-url',
  requireAuth,
  requireHandle,
  validateRequest(attemptParamsSchema, 'params'),
  getAttemptVideoUrl,
);
router.delete(
  '/:id',
  requireAuth,
  validateRequest(attemptParamsSchema, 'params'),
  deleteAttempt,
);

export default router;
