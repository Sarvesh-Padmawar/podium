import { Router } from 'express';
import { z } from 'zod';
import {
  getMe,
  googleLogin,
  linkGoogle,
  login,
  logout,
  register,
  setHandle,
} from '../controllers/authController.js';
import { googleAuthRateLimit } from '../middleware/authRateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  googleCredentialSchema,
  googleLinkSchema,
  handleBodySchema,
  loginSchema,
  registerSchema,
} from '../utils/authSchemas.js';

const emptyBodySchema = z.object({}).strict();
const router = Router();

router.post(
  '/google',
  googleAuthRateLimit,
  validateRequest(googleCredentialSchema),
  googleLogin,
);
router.post(
  '/google/link',
  requireAuth,
  googleAuthRateLimit,
  validateRequest(googleLinkSchema),
  linkGoogle,
);
router.post(
  '/handle',
  requireAuth,
  validateRequest(handleBodySchema),
  setHandle,
);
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
