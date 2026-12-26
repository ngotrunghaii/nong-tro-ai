import express from 'express';
import cors from 'cors';
import { requestLogger } from './middleware/requestLogger.js';
import helmet from 'helmet';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import cultivationAreaRoutes from './routes/cultivationArea.routes.js';
import seasonRoutes from './routes/season.routes.js';
import expenseRoutes from './routes/expense.routes.js';
import harvestRoutes from './routes/harvest.routes.js';
import farmingLogRoutes from './routes/farmingLog.routes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import aiDiagnosisRoutes from './routes/aiDiagnosisRoutes.js';
import diagnosisRoutes from './routes/diagnosisRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { notFound, errorMiddleware } from './middleware/errorMiddleware.js';

const app = express();

// Security Config
app.disable('x-powered-by');
app.set('trust proxy', 1);
// Log early parser/CORS failures as well as routed responses.
app.use(requestLogger);
app.use(helmet());

// CORS Config
const normalizeOrigin = (origin = '') => origin.trim().replace(/\/$/, '');

const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  'https://nong-tro-ai.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]
  .filter(Boolean)
  .map(normalizeOrigin);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    const normalizedOrigin = normalizeOrigin(origin);

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS Policy: Domain này không được phép truy cập: ${origin}`));
  },
  credentials: true,
}));

// Middleware
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/cultivation-areas', cultivationAreaRoutes);
app.use('/api/cultivation-areas/:cultivationAreaId/seasons', seasonRoutes);
app.use('/api/cultivation-areas', expenseRoutes);
app.use('/api/cultivation-areas', harvestRoutes);
app.use('/api/cultivation-areas', farmingLogRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/ai-diagnosis', aiDiagnosisRoutes);
app.use('/api/diagnoses', diagnosisRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/notifications', notificationRoutes);

// Error Handling
app.use(notFound);
app.use(errorMiddleware);

export default app;