import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createHarvest, getHarvests } from '../controllers/harvest.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/harvests', protect, createHarvest);
router.get('/:cultivationAreaId/harvests', protect, getHarvests);

export default router;
