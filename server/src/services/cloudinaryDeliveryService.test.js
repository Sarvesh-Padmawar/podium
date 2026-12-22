import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrivateVideoUrl } from './cloudinaryDeliveryService.js';

test('creates an expiring authenticated Cloudinary video download URL', () => {
  const originalEnvironment = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret';

  try {
    const result = createPrivateVideoUrl(
      'podium/user/recording',
      'video/webm;codecs=vp8,opus',
    );
    const url = new URL(result.url);

    assert.equal(url.protocol, 'https:');
    assert.equal(url.searchParams.get('type'), 'authenticated');
    assert.equal(url.searchParams.get('format'), 'webm');
    assert.equal(Number(url.searchParams.get('expires_at')), result.expiresAt);
    assert.equal(url.searchParams.has('signature'), true);
  } finally {
    if (originalEnvironment.cloudName === undefined) {
      delete process.env.CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.CLOUDINARY_CLOUD_NAME = originalEnvironment.cloudName;
    }
    if (originalEnvironment.apiKey === undefined) {
      delete process.env.CLOUDINARY_API_KEY;
    } else {
      process.env.CLOUDINARY_API_KEY = originalEnvironment.apiKey;
    }
    if (originalEnvironment.apiSecret === undefined) {
      delete process.env.CLOUDINARY_API_SECRET;
    } else {
      process.env.CLOUDINARY_API_SECRET = originalEnvironment.apiSecret;
    }
  }
});
