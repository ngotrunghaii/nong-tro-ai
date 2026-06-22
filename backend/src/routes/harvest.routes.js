import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createHarvest, getHarvests, updateHarvest, archiveHarvest } from '../controllers/harvest.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/harvests', protect, createHarvest);
router.get('/:cultivationAreaId/harvests', protect, getHarvests);
router.put('/:cultivationAreaId/harvests/:harvestId', protect, updateHarvest);
router.patch('/:cultivationAreaId/harvests/:harvestId/archive', protect, archiveHarvest);

export default router;
