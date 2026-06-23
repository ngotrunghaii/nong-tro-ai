import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createFarmingLog, getFarmingLogs, updateFarmingLog, archiveFarmingLog } from '../controllers/farmingLog.controller.js';
import { uploadFarmingLogImages } from '../middlewares/uploadMiddleware.js';


const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/farming-logs', protect, uploadFarmingLogImages, createFarmingLog);

router.get('/:cultivationAreaId/farming-logs', protect, getFarmingLogs);

router.put('/:cultivationAreaId/farming-logs/:logId', protect, updateFarmingLog);

router.patch('/:cultivationAreaId/farming-logs/:logId/archive', protect, archiveFarmingLog);

export default router;
