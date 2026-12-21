import { Router } from 'express';
import { z } from 'zod';
import {
  getTodayTopic,
  getTracks,
} from '../controllers/topicController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const todayQuerySchema = z
  .object({
    track: z
      .enum(['placement_hr', 'tech_60s', 'abstract', 'research'])
      .optional()
      .default('placement_hr'),
  })
  .strict();

const emptyBodySchema = z.object({}).strict();
const router = Router();

router.get(
  '/today',
  requireAuth,
  validateRequest(todayQuerySchema, 'query'),
  getTodayTopic,
);
router.get(
  '/tracks',
  requireAuth,
  validateRequest(emptyBodySchema),
  getTracks,
);

export default router;
