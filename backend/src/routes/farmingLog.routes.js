import { draftSubmissionStatus } from '../utils/draftSubmissionStatus.js';
import FarmingLog from '../models/FarmingLog.js';
import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createFarmingLog, getFarmingLogs, getFarmingLogById, updateFarmingLog, archiveFarmingLog } from '../controllers/farmingLog.controller.js';
import { limitImageUploads } from '../middlewares/imageUploadLimit.js';
import { uploadFarmingLogImages } from '../middlewares/uploadMiddleware.js';


const router = express.Router({ mergeParams: true });

router.get('/:cultivationAreaId/farming-logs/submissions/:submissionKey', protect, draftSubmissionStatus(FarmingLog, 'FARMING_LOG'));

router.post('/:cultivationAreaId/farming-logs', protect, limitImageUploads(5), uploadFarmingLogImages, createFarmingLog);

router.get('/:cultivationAreaId/farming-logs', protect, getFarmingLogs);

router.get('/:cultivationAreaId/farming-logs/:logId', protect, getFarmingLogById);

router.put('/:cultivationAreaId/farming-logs/:logId', protect, updateFarmingLog);

router.patch('/:cultivationAreaId/farming-logs/:logId/archive', protect, archiveFarmingLog);

export default router;
