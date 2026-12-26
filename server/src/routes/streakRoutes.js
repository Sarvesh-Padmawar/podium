import { Router } from 'express';
import { z } from 'zod';
import {
  getStreak,
  getStreakCalendar,
} from '../controllers/streakController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const calendarQuerySchema = z
  .object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must use YYYY-MM format'),
  })
  .strict();

const router = Router();

router.get('/', requireAuth, getStreak);
router.get(
  '/calendar',
  requireAuth,
  validateRequest(calendarQuerySchema, 'query'),
  getStreakCalendar,
);

export default router;
