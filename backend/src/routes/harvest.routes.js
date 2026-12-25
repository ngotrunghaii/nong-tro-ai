import { draftSubmissionStatus } from '../utils/draftSubmissionStatus.js';
import Harvest from '../models/Harvest.js';
import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createHarvest, getHarvests, getHarvestById, updateHarvest, archiveHarvest } from '../controllers/harvest.controller.js';

const router = express.Router({ mergeParams: true });

router.get('/:cultivationAreaId/harvests/submissions/:submissionKey', protect, draftSubmissionStatus(Harvest, 'HARVEST'));

router.post('/:cultivationAreaId/harvests', protect, createHarvest);
router.get('/:cultivationAreaId/harvests', protect, getHarvests);
router.get('/:cultivationAreaId/harvests/:harvestId', protect, getHarvestById);
router.put('/:cultivationAreaId/harvests/:harvestId', protect, updateHarvest);
router.patch('/:cultivationAreaId/harvests/:harvestId/archive', protect, archiveHarvest);

export default router;
