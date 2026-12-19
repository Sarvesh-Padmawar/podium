import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import topicRoutes from './routes/topicRoutes.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorMiddleware.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json());

app.use('/api/v1', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/topics', topicRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
