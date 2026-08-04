import express from 'express';
import { getWeatherForecast, getWeatherOverview, getWeatherByArea, getPopularLocations, searchGeocodeLocations } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Endpoint chính: Dự báo thời tiết & khuyến cáo canh tác (hỗ trợ cultivationAreaId, lat, lng, q, location, province, district)
router.get('/forecast', protect, getWeatherForecast);

// Tìm kiếm địa danh lấy tọa độ
router.get('/geocode', protect, searchGeocodeLocations);

// Lấy danh sách địa phương phổ biến
router.get('/popular-locations', protect, getPopularLocations);

// Tương thích ngược: Lấy thông tin thời tiết tổng quan
router.get('/overview', protect, getWeatherOverview);

// Tương thích ngược: Lấy thông tin thời tiết cho 1 khu canh tác cụ thể
router.get('/area/:areaId', protect, getWeatherByArea);

export default router;
