import mongoose from 'mongoose';

export function getHealth(request, response) {
  const dbStatus =
    mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  response.status(200).json({
    status: 'ok',
    db: dbStatus,
  });
}
