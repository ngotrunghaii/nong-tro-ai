import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createSeason, getSeasons } from '../controllers/season.controller.js';

const router = express.Router({ mergeParams: true });

router.get('/', protect, getSeasons);
router.post('/', protect, createSeason);

export default router;
