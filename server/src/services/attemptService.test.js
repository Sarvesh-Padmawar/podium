import test from 'node:test';
import assert from 'node:assert/strict';
import { isCloudinaryPublicIdOwnedByUser } from './attemptService.js';

test('only accepts Cloudinary public IDs inside the authenticated user folder', () => {
  assert.equal(
    isCloudinaryPublicIdOwnedByUser(
      'podium/user-123/123e4567-e89b-42d3-a456-426614174000',
      'user-123',
    ),
    true,
  );
  assert.equal(
    isCloudinaryPublicIdOwnedByUser(
      'podium/user-1234/123e4567-e89b-42d3-a456-426614174000',
      'user-123',
    ),
    false,
  );
  assert.equal(
    isCloudinaryPublicIdOwnedByUser(
      'podium/user-123/../another-user/recording',
      'user-123',
    ),
    false,
  );
});
