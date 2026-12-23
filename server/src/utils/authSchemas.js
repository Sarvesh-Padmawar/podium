import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be 72 bytes or fewer',
  );

export const handleSchema = z
  .string()
  .trim()
  .regex(
    /^[a-zA-Z0-9_]{3,20}$/,
    'Handle must be 3-20 characters using only letters, numbers, and underscores',
  )
  .toLowerCase();

const emailSchema = z
  .string()
  .trim()
  .email('Enter a valid email address')
  .toLowerCase();

const credentialSchema = z.string().trim().min(1).max(8192);

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    handle: handleSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const googleCredentialSchema = z
  .object({ credential: credentialSchema })
  .strict();

export const googleLinkSchema = z
  .object({
    credential: credentialSchema,
    password: passwordSchema,
  })
  .strict();

export const handleBodySchema = z
  .object({ handle: handleSchema })
  .strict();
