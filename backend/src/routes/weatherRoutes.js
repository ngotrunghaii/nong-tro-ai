import express from 'express';
import { getWeatherOverview, getWeatherByArea } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Lấy thông tin thời tiết tổng quan, bắt buộc đăng nhập
router.get('/overview', protect, getWeatherOverview);

// Lấy thông tin thời tiết cho 1 khu canh tác cụ thể
router.get('/area/:areaId', protect, getWeatherByArea);

export default router;
