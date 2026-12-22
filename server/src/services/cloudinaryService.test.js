import test from 'node:test';
import assert from 'node:assert/strict';
import { v2 as cloudinary } from 'cloudinary';
import {
  createUploadSignature,
  signCloudinaryParameters,
} from './cloudinaryService.js';

test('upload signatures are bound to a generated user folder and authenticated type', () => {
  const originalEnvironment = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret';

  try {
    const result = createUploadSignature('user-123');

    assert.equal(result.folder, 'podium/user-123');
    assert.match(
      result.publicId,
      /^podium\/user-123\/[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i,
    );
    assert.equal(result.type, 'authenticated');
    assert.equal(result.cloudName, 'test-cloud');
    assert.equal(result.apiKey, 'test-api-key');
    assert.equal(
      result.signature,
      signCloudinaryParameters(
        {
          asset_folder: result.folder,
          public_id: result.publicId,
          timestamp: result.timestamp,
          type: result.type,
        },
        'test-api-secret',
      ),
    );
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

test('Cloudinary upload signatures do not depend on parameter insertion order', () => {
  const firstSignature = signCloudinaryParameters(
    { asset_folder: 'podium/user', public_id: 'podium/user/recording', timestamp: 123, type: 'authenticated' },
    'test-secret',
  );
  const secondSignature = signCloudinaryParameters(
    { type: 'authenticated', timestamp: 123, public_id: 'podium/user/recording', asset_folder: 'podium/user' },
    'test-secret',
  );

  assert.equal(firstSignature, secondSignature);
  assert.match(firstSignature, /^[a-f0-9]{40}$/);
});

test('upload signature matches Cloudinary SDK signing for the submitted parameters', () => {
  const parameters = {
    asset_folder: 'podium/user',
    public_id: 'podium/user/recording',
    timestamp: 123,
    type: 'authenticated',
  };

  assert.equal(
    signCloudinaryParameters(parameters, 'test-secret'),
    cloudinary.utils.api_sign_request(parameters, 'test-secret'),
  );
});

test('changing a signed Cloudinary parameter changes the signature', () => {
  const authenticatedSignature = signCloudinaryParameters(
    { asset_folder: 'podium/user', public_id: 'podium/user/recording', timestamp: 123, type: 'authenticated' },
    'test-secret',
  );
  const publicSignature = signCloudinaryParameters(
    { asset_folder: 'podium/user', public_id: 'podium/user/recording', timestamp: 123, type: 'upload' },
    'test-secret',
  );

  assert.notEqual(authenticatedSignature, publicSignature);
});
