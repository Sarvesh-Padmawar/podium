import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ message: 'Authentication required' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('Authentication is not configured');
    error.statusCode = 500;
    return next(error);
  }

  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    return response.status(401).json({ message: 'Invalid or expired session' });
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    return response.status(401).json({ message: 'Invalid or expired session' });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return response.status(401).json({ message: 'Invalid or expired session' });
    }

    request.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
