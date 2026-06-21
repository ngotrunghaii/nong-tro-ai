import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createHarvest } from '../controllers/harvest.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/harvests', protect, createHarvest);

export default router;
