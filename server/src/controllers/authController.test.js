import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import {
  googleLogin,
  linkGoogle,
  login,
  setHandle,
} from './authController.js';

const jwtSecret = 'auth-controller-test-secret';
const googleClientId = 'podium-test-client';
const googlePayload = {
  iss: 'https://accounts.google.com',
  sub: 'google-subject-123',
  email: 'student@example.com',
  email_verified: true,
  exp: Math.floor(Date.now() / 1000) + 60,
};

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function createUser(overrides = {}) {
  return {
    id: 'user-id',
    _id: 'user-id',
    email: 'student@example.com',
    handle: 'student_1',
    avatarSeed: 'avatar-seed',
    introvertMode: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

async function withGooglePayload(callback, payload = googlePayload) {
  const originalSecret = process.env.JWT_SECRET;
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  const originalVerifier = OAuth2Client.prototype.verifyIdToken;
  process.env.JWT_SECRET = jwtSecret;
  process.env.GOOGLE_CLIENT_ID = googleClientId;
  OAuth2Client.prototype.verifyIdToken = async (options) => {
    assert.equal(options.audience, googleClientId);
    return { getPayload: () => payload };
  };

  try {
    await callback();
  } finally {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
    OAuth2Client.prototype.verifyIdToken = originalVerifier;
  }
}

function restoreModelMethods(originals) {
  for (const [name, method] of Object.entries(originals)) {
    User[name] = method;
  }
}

test('Google sign-in logs in an account already found by googleId', async () => {
  const originalFindOne = User.findOne;
  const user = createUser();
  const queries = [];
  User.findOne = async (query) => {
    queries.push(query);
    return user;
  };
  const response = createResponse();

  try {
    await withGooglePayload(() => googleLogin(
      { body: { credential: 'valid-id-token' } },
      response,
      (error) => { throw error; },
    ));

    assert.deepEqual(queries, [{ googleId: googlePayload.sub }]);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.needsHandle, false);
    const claims = jwt.verify(response.body.token, jwtSecret);
    assert.deepEqual(Object.keys(claims).sort(), ['exp', 'iat', 'sub']);
    assert.equal(claims.sub, user.id);
  } finally {
    restoreModelMethods({ findOne: originalFindOne });
  }
});

test('Google sign-in does not automatically link a matching password account', async () => {
  const originalFindOne = User.findOne;
  const passwordUser = createUser({ googleId: undefined });
  User.findOne = async (query) => (
    query.googleId ? null : passwordUser
  );
  const response = createResponse();

  try {
    await withGooglePayload(() => googleLogin(
      { body: { credential: 'valid-id-token' } },
      response,
      (error) => { throw error; },
    ));

    assert.equal(response.statusCode, 409);
    assert.match(response.body.message, /sign in with your password/i);
  } finally {
    restoreModelMethods({ findOne: originalFindOne });
  }
});

test('Google sign-in creates a handle-less account without Google profile data', async () => {
  const originals = {
    findOne: User.findOne,
    create: User.create,
  };
  let created;
  User.findOne = async () => null;
  User.create = async (data) => {
    created = data;
    return createUser({ ...data, id: 'new-user-id', handle: undefined });
  };
  const response = createResponse();

  try {
    await withGooglePayload(() => googleLogin(
      { body: { credential: 'valid-id-token' } },
      response,
      (error) => { throw error; },
    ));

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.needsHandle, true);
    assert.equal(response.body.user.handle, null);
    assert.equal(created.email, googlePayload.email);
    assert.equal(created.googleId, googlePayload.sub);
    assert.equal(created.emailVerified, true);
    assert.equal(created.introvertMode, true);
    assert.equal('handle' in created, false);
    assert.equal('name' in created, false);
    assert.equal('picture' in created, false);
    const claims = jwt.verify(response.body.token, jwtSecret);
    assert.deepEqual(Object.keys(claims).sort(), ['exp', 'iat', 'sub']);
  } finally {
    restoreModelMethods(originals);
  }
});

test('explicit Google linking verifies the password and matching Google email', async () => {
  const originals = {
    findById: User.findById,
    findOneAndUpdate: User.findOneAndUpdate,
  };
  const user = createUser({
    _id: 'password-user-id',
    passwordHash: await bcrypt.hash('correct-password', 4),
  });
  User.findById = () => ({ select: async () => user });
  User.findOneAndUpdate = async (filter, update) => (
    createUser({
      ...user,
      ...update.$set,
      id: 'password-user-id',
      _id: 'password-user-id',
    })
  );
  const response = createResponse();

  try {
    await withGooglePayload(() => linkGoogle(
      {
        body: { credential: 'valid-id-token', password: 'correct-password' },
        user: { _id: user._id },
      },
      response,
      (error) => { throw error; },
    ));

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.linked, true);
    assert.equal(response.body.user.googleLinked, true);
  } finally {
    restoreModelMethods(originals);
  }
});

test('explicit Google linking rejects a different email before updating the account', async () => {
  const originals = {
    findById: User.findById,
    findOneAndUpdate: User.findOneAndUpdate,
  };
  const user = createUser({
    passwordHash: await bcrypt.hash('correct-password', 4),
  });
  let updateCalled = false;
  User.findById = () => ({ select: async () => user });
  User.findOneAndUpdate = async () => {
    updateCalled = true;
    return user;
  };
  const response = createResponse();

  try {
    await withGooglePayload(() => linkGoogle(
      {
        body: { credential: 'valid-id-token', password: 'correct-password' },
        user: { _id: user._id },
      },
      response,
      (error) => { throw error; },
    ), { ...googlePayload, email: 'different@example.com' });

    assert.equal(response.statusCode, 400);
    assert.equal(updateCalled, false);
  } finally {
    restoreModelMethods(originals);
  }
});

test('handle endpoint sets the handle once and reports uniqueness conflicts', async () => {
  const originalFindOneAndUpdate = User.findOneAndUpdate;
  const user = createUser({ handle: undefined });
  let filter;
  User.findOneAndUpdate = async (query, update, options) => {
    filter = { query, update, options };
    return createUser({ handle: update.$set.handle });
  };
  const response = createResponse();

  try {
    await setHandle(
      { body: { handle: 'first_handle' }, user: { _id: user._id } },
      response,
      (error) => { throw error; },
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.needsHandle, false);
    assert.equal(filter.update.$set.handle, 'first_handle');
    assert.equal(filter.options.returnDocument, 'after');
    assert.ok(filter.query.$or.some((condition) => (
      condition.handle?.$exists === false
    )));

    User.findOneAndUpdate = async () => {
      const error = new Error('Duplicate handle');
      error.code = 11000;
      throw error;
    };
    const conflict = createResponse();
    await setHandle(
      { body: { handle: 'taken_handle' }, user: { _id: user._id } },
      conflict,
      (error) => { throw error; },
    );
    assert.equal(conflict.statusCode, 409);

    User.findOneAndUpdate = async () => null;
    const alreadySet = createResponse();
    await setHandle(
      { body: { handle: 'another_handle' }, user: { _id: user._id } },
      alreadySet,
      (error) => { throw error; },
    );
    assert.equal(alreadySet.statusCode, 409);
    assert.match(alreadySet.body.message, /only be set once/);
  } finally {
    restoreModelMethods({ findOneAndUpdate: originalFindOneAndUpdate });
  }
});

test('password login gives Google-only and unknown emails the same failure', async () => {
  const originalSecret = process.env.JWT_SECRET;
  const originals = {
    findOne: User.findOne,
    hash: bcrypt.hash,
  };
  process.env.JWT_SECRET = jwtSecret;
  bcrypt.hash = async () => 'dummy-hash';
  const results = [];

  try {
    for (const user of [null, createUser({ passwordHash: undefined })]) {
      User.findOne = () => ({ select: async () => user });
      const response = createResponse();
      await login(
        { body: { email: 'student@example.com', password: 'password123' } },
        response,
        (error) => { throw error; },
      );
      results.push({ statusCode: response.statusCode, body: response.body });
    }

    assert.deepEqual(results[0], results[1]);
    assert.deepEqual(results[0], {
      statusCode: 401,
      body: { message: 'Invalid email or password.' },
    });
  } finally {
    restoreModelMethods({ findOne: originals.findOne });
    bcrypt.hash = originals.hash;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
