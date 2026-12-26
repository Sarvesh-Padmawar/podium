import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import topicRoutes from './routes/topicRoutes.js';
import attemptRoutes from './routes/attemptRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import streakRoutes from './routes/streakRoutes.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorMiddleware.js';

const app = express();

app.set('trust proxy', 1);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json());

app.use('/api/v1', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/topics', topicRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/attempts', attemptRoutes);
app.use('/api/v1/streak', streakRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
