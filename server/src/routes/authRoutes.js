import { Router } from 'express';
import { z } from 'zod';
import {
  getMe,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be 72 bytes or fewer',
  );

const registerSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address').toLowerCase(),
    password: passwordSchema,
    handle: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9_]{3,20}$/,
        'Handle must be 3-20 characters using only letters, numbers, and underscores',
      )
      .toLowerCase(),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address').toLowerCase(),
    password: passwordSchema,
  })
  .strict();

const emptyBodySchema = z.object({}).strict();
const router = Router();

router.post('/register', validateRequest(registerSchema), register);
router.post('/login', validateRequest(loginSchema), login);
router.post(
  '/logout',
  validateRequest(emptyBodySchema),
  requireAuth,
  logout,
);
router.get(
  '/me',
  validateRequest(emptyBodySchema),
  requireAuth,
  getMe,
);

export default router;
