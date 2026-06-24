import express from 'express';
import { getWeatherOverview } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Lấy thông tin thời tiết tổng quan, không bắt buộc đăng nhập để test, nhưng trong thực tế nên có protect
router.get('/overview', getWeatherOverview);

export default router;
