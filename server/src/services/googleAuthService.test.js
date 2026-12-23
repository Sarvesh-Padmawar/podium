import test from 'node:test';
import assert from 'node:assert/strict';
import { createGoogleCredentialVerifier } from './googleAuthService.js';

const audience = 'podium-google-client';
const validPayload = {
  iss: 'https://accounts.google.com',
  sub: 'google-subject-123',
  email: 'Student@Example.com',
  email_verified: true,
  exp: Math.floor(Date.now() / 1000) + 60,
};

function createVerifier(payload, expectedAudience = audience) {
  return createGoogleCredentialVerifier(async (options) => {
    if (options.audience !== expectedAudience) {
      throw new Error('Wrong audience');
    }
    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error('Expired token');
    }
    return { getPayload: () => payload };
  });
}

test('verifies a Google credential and returns only the stable identity fields', async () => {
  const verify = createVerifier(validPayload);

  assert.deepEqual(await verify('signed-id-token', audience), {
    googleId: 'google-subject-123',
    email: 'student@example.com',
  });
});

test('rejects a credential when the verifier rejects its audience', async () => {
  const verify = createVerifier(validPayload);

  await assert.rejects(
    verify('signed-id-token', 'another-client'),
    { statusCode: 401, message: 'Google credential is invalid or expired.' },
  );
});

test('rejects an expired credential', async () => {
  const verify = createVerifier({
    ...validPayload,
    exp: Math.floor(Date.now() / 1000) - 1,
  });

  await assert.rejects(
    verify('expired-id-token', audience),
    { statusCode: 401, message: 'Google credential is invalid or expired.' },
  );
});

test('rejects a credential without a verified email', async () => {
  const verify = createVerifier({ ...validPayload, email_verified: false });

  await assert.rejects(
    verify('unverified-id-token', audience),
    { statusCode: 401, message: 'Google credential is invalid or expired.' },
  );
});
