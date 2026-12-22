import { createUploadSignature } from '../services/cloudinaryService.js';

export function signUpload(request, response, next) {
  try {
    return response.status(200).json(createUploadSignature(request.user.id));
  } catch (error) {
    return next(error);
  }
}
