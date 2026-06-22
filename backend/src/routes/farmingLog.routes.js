import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createFarmingLog } from '../controllers/farmingLog.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/farming-logs', protect, createFarmingLog);

export default router;
