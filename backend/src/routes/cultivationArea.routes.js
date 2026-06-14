import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadCultivationImage } from '../middlewares/uploadMiddleware.js';
import { createCultivationArea } from '../controllers/cultivationArea.controller.js';

const router = express.Router();

router.post('/', protect, uploadCultivationImage, createCultivationArea);

export default router;
