import { v2 as cloudinary } from 'cloudinary';
import { getCloudinaryCredentials } from '../config/cloudinary.js';

const deliveryUrlLifetimeSeconds = 5 * 60;

export function createPrivateVideoUrl(publicId, mimeType) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  const format = mimeType.split('/')[1].split(';')[0];
  const expiresAt = Math.floor(Date.now() / 1000) + deliveryUrlLifetimeSeconds;
  const url = cloudinary.utils.private_download_url(publicId, format, {
    expires_at: expiresAt,
    resource_type: 'video',
    type: 'authenticated',
  });

  return { url, expiresAt };
}
