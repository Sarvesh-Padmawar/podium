import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const passwordSaltRounds = 12;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('Authentication is not configured');
    error.statusCode = 500;
    throw error;
  }

  return secret;
}

function createToken(user, secret) {
  return jwt.sign(
    { sub: user.id },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

function toPublicUser(user) {
  return {
    id: user.id,
    handle: user.handle,
    avatarSeed: user.avatarSeed,
    introvertMode: user.introvertMode,
    createdAt: user.createdAt,
  };
}

export async function register(request, response, next) {
  const { email, password, handle } = request.body;

  try {
    const secret = getJwtSecret();
    const passwordHash = await bcrypt.hash(password, passwordSaltRounds);
    const user = await User.create({ email, passwordHash, handle });

    return response.status(201).json({
      token: createToken(user, secret),
      user: toPublicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: 'Unable to register with those details.',
      });
    }

    return next(error);
  }
}

export async function login(request, response, next) {
  const { email, password } = request.body;

  try {
    const secret = getJwtSecret();
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      await bcrypt.hash(password, passwordSaltRounds);
      return response.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ message: 'Invalid email or password.' });
    }

    return response.status(200).json({
      token: createToken(user, secret),
      user: toPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(request, response) {
  return response.status(200).json({ message: 'Logged out successfully.' });
}

export function getMe(request, response) {
  return response.status(200).json({ user: toPublicUser(request.user) });
}
