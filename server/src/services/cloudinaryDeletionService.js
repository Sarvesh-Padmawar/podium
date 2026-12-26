import { v2 as cloudinary } from 'cloudinary';
import { getCloudinaryCredentials } from '../config/cloudinary.js';

export async function deletePrivateVideo(publicId) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'video',
    type: 'authenticated',
    invalidate: true,
  });

  if (result.result !== 'ok' && result.result !== 'not found') {
    const error = new Error('Cloudinary did not confirm deletion of the video.');
    error.statusCode = 502;
    throw error;
  }

  return result;
}
