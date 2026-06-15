import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadCultivationImage } from '../middlewares/uploadMiddleware.js';
import { 
  createCultivationArea, 
  getCultivationAreas, 
  getCultivationAreaById 
} from '../controllers/cultivationArea.controller.js';

const router = express.Router();

router.get('/', protect, getCultivationAreas);
router.get('/:id', protect, getCultivationAreaById);
router.post('/', protect, uploadCultivationImage, createCultivationArea);

export default router;
