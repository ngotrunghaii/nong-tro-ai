import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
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
import { notFound, errorMiddleware } from './middleware/errorMiddleware.js';

const app = express();

// Security Config
app.disable('x-powered-by');
app.set('trust proxy', 1); // For rate limit behind proxies like Render/Railway
app.use(helmet());

// Middleware
const allowedOrigins = process.env.NODE_ENV === 'production' 
  ? [process.env.FRONTEND_URL] 
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // Allow server-to-server or tools like Postman
    
    if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL) {
      console.error('LỖI CẤU HÌNH: Thiếu biến FRONTEND_URL trong môi trường production');
      return callback(new Error('Lỗi cấu hình máy chủ CORS.'));
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    callback(new Error('CORS Policy: Domain này không được phép truy cập.'));
  },
  credentials: true
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(morgan('dev'));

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

// Error Handling
app.use(notFound);
app.use(errorMiddleware);

export default app;
