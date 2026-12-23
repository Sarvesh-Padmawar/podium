import { Router } from 'express';
import { z } from 'zod';
import {
  getShuffleTopic,
  getTodayTopic,
  getTracks,
} from '../controllers/topicController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireHandle } from '../middleware/requireHandle.js';
import { validateRequest } from '../middleware/validateRequest.js';

const todayQuerySchema = z
  .object({
    track: z
      .enum(['placement_hr', 'tech_60s', 'abstract', 'research'])
      .optional()
      .default('placement_hr'),
  })
  .strict();

const excludeIdsSchema = z.preprocess(
  (value) => {
    if (typeof value === 'string') {
      return value.split(',').filter(Boolean);
    }
    return value;
  },
  z.array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid topic id')).optional(),
);

const shuffleQuerySchema = z
  .object({
    track: z.enum(['placement_hr', 'tech_60s', 'abstract', 'research']),
    excludeIds: excludeIdsSchema,
  })
  .strict();

const emptyBodySchema = z.object({}).strict();
const router = Router();

router.get(
  '/shuffle',
  requireAuth,
  requireHandle,
  validateRequest(shuffleQuerySchema, 'query'),
  getShuffleTopic,
);
router.get(
  '/today',
  requireAuth,
  requireHandle,
  validateRequest(todayQuerySchema, 'query'),
  getTodayTopic,
);
router.get(
  '/tracks',
  requireAuth,
  requireHandle,
  validateRequest(emptyBodySchema),
  getTracks,
);

export default router;
