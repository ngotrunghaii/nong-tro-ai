import express from 'express';
import { createFeedback, getMyFeedback } from '../controllers/feedbackController.js';
import { protect } from '../middleware/authMiddleware.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiter for sending feedback (max 5 requests per 30 minutes)
const feedbackLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, // 30 minutes
  max: 5,
  message: {
    success: false,
    message: 'Bạn đã gửi quá nhiều phản hồi. Vui lòng thử lại sau 30 phút.'
  }
});

router.route('/')
  .post(protect, feedbackLimiter, createFeedback);

router.route('/my-feedback')
  .get(protect, getMyFeedback);

export default router;
