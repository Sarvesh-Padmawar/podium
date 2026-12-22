import { createHash, randomUUID } from 'node:crypto';
import { getCloudinaryCredentials } from '../config/cloudinary.js';

export function signCloudinaryParameters(parameters, apiSecret) {
  const parameterString = Object.entries(parameters)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');

  return createHash('sha1')
    .update(`${parameterString}${apiSecret}`)
    .digest('hex');
}

export function createUploadSignature(userId) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const folder = `podium/${userId}`;
  const publicId = `${folder}/${randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const type = 'authenticated';
  const signature = signCloudinaryParameters(
    { asset_folder: folder, public_id: publicId, timestamp, type },
    apiSecret,
  );

  return {
    signature,
    timestamp,
    apiKey,
    cloudName,
    folder,
    publicId,
    type,
  };
}
