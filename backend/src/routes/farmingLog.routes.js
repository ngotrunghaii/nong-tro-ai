import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createFarmingLog, getFarmingLogs } from '../controllers/farmingLog.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/farming-logs', protect, createFarmingLog);
router.get('/:cultivationAreaId/farming-logs', protect, getFarmingLogs);

export default router;
