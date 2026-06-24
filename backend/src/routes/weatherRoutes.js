import express from 'express';
import { getWeatherOverview } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Lấy thông tin thời tiết tổng quan, bắt buộc đăng nhập
router.get('/overview', protect, getWeatherOverview);

export default router;
