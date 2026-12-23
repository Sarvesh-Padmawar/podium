import { Router } from 'express';
import { z } from 'zod';
import { signUpload } from '../controllers/uploadsController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireHandle } from '../middleware/requireHandle.js';
import { validateRequest } from '../middleware/validateRequest.js';

const emptyBodySchema = z.object({}).strict();
const router = Router();

router.post(
  '/sign',
  requireAuth,
  requireHandle,
  validateRequest(emptyBodySchema),
  signUpload,
);

export default router;
