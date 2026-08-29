import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createSeason,
  getSeasons,
  getSeasonById,
  updateSeason,
  archiveSeason,
} from '../controllers/season.controller.js';

const router = express.Router({ mergeParams: true });

router.route('/')
  .get(protect, getSeasons)
  .post(protect, createSeason);

router.route('/:id')
  .get(protect, getSeasonById)
  .put(protect, updateSeason)
  .delete(protect, archiveSeason);

router.patch('/:id/archive', protect, archiveSeason);

export default router;
