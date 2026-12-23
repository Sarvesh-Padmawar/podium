import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { verifyGoogleCredential } from '../services/googleAuthService.js';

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
    handle: user.handle || null,
    avatarSeed: user.avatarSeed,
    introvertMode: user.introvertMode,
    googleLinked: Boolean(user.googleId),
    createdAt: user.createdAt,
  };
}

function toAuthResponse(user, secret) {
  return {
    token: createToken(user, secret),
    user: toPublicUser(user),
    needsHandle: !user.handle,
  };
}

function invalidPasswordResponse(response) {
  return response.status(401).json({ message: 'Invalid email or password.' });
}

export async function register(request, response, next) {
  const { email, password, handle } = request.body;

  try {
    const secret = getJwtSecret();
    const passwordHash = await bcrypt.hash(password, passwordSaltRounds);
    const user = await User.create({ email, passwordHash, handle });

    return response.status(201).json({
      ...toAuthResponse(user, secret),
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
    if (!user || !user.passwordHash) {
      await bcrypt.hash(password, passwordSaltRounds);
      return invalidPasswordResponse(response);
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      return invalidPasswordResponse(response);
    }

    return response.status(200).json(toAuthResponse(user, secret));
  } catch (error) {
    return next(error);
  }
}

export async function googleLogin(request, response, next) {
  const { credential } = request.body;
  let identity;
  let secret;

  try {
    secret = getJwtSecret();
    identity = await verifyGoogleCredential(credential);
    const linkedUser = await User.findOne({ googleId: identity.googleId });
    if (linkedUser) {
      return response.status(200).json(toAuthResponse(linkedUser, secret));
    }

    const emailUser = await User.findOne({ email: identity.email });
    if (emailUser) {
      return response.status(409).json({
        message: 'A password account already exists for this Google email. Sign in with your password to link Google.',
      });
    }

    const user = await User.create({
      email: identity.email,
      googleId: identity.googleId,
      emailVerified: true,
      introvertMode: true,
    });
    return response.status(201).json(toAuthResponse(user, secret));
  } catch (error) {
    if (error.code === 11000) {
      try {
        const linkedUser = identity
          ? await User.findOne({ googleId: identity.googleId })
          : null;
        if (linkedUser) {
          return response.status(200).json(toAuthResponse(linkedUser, secret));
        }
        return response.status(409).json({
          message: 'A password account already exists for this Google email. Sign in with your password to link Google.',
        });
      } catch (lookupError) {
        return next(lookupError);
      }
    }

    return next(error);
  }
}

export async function linkGoogle(request, response, next) {
  const { credential, password } = request.body;

  try {
    const user = await User.findById(request.user._id).select('+passwordHash');
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({
        message: 'Unable to verify this password account.',
      });
    }

    const identity = await verifyGoogleCredential(credential);
    if (identity.email !== user.email) {
      return response.status(400).json({
        message: 'The Google account email must match this password account.',
      });
    }

    const linkedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        $or: [
          { googleId: { $exists: false } },
          { googleId: null },
        ],
      },
      {
        $set: {
          googleId: identity.googleId,
          emailVerified: true,
        },
      },
      { returnDocument: 'after' },
    );
    if (!linkedUser) {
      return response.status(409).json({
        message: 'A Google account is already linked.',
      });
    }

    return response.status(200).json({
      user: toPublicUser(linkedUser),
      linked: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: 'This Google account is already linked to another account.',
      });
    }
    return next(error);
  }
}

export async function setHandle(request, response, next) {
  const { handle } = request.body;

  try {
    const user = await User.findOneAndUpdate(
      {
        _id: request.user._id,
        $or: [
          { handle: { $exists: false } },
          { handle: null },
          { handle: '' },
        ],
      },
      { $set: { handle } },
      { returnDocument: 'after', runValidators: true },
    );

    if (!user) {
      return response.status(409).json({
        message: 'A handle can only be set once.',
      });
    }

    return response.status(200).json({
      user: toPublicUser(user),
      needsHandle: false,
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({
        message: 'Unable to set that handle.',
      });
    }
    return next(error);
  }
}

export function logout(request, response) {
  return response.status(200).json({ message: 'Logged out successfully.' });
}

export function getMe(request, response) {
  return response.status(200).json({ user: toPublicUser(request.user) });
}
