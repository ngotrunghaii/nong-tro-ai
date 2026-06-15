import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createSeason } from '../controllers/season.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/', protect, createSeason);

export default router;
