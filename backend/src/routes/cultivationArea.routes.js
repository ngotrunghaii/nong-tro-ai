import express from 'express';
import { ledgerSummary } from '../controllers/ledgerSummary.controller.js';
import { protect } from '../middleware/authMiddleware.js';
import { limitImageUploads } from '../middlewares/imageUploadLimit.js';
import { uploadCultivationImage } from '../middlewares/uploadMiddleware.js';
import { 
  createCultivationArea, 
  getCultivationAreas, 
  getCultivationStats,
  getCultivationAreaById,
  updateCultivationArea,
  archiveCultivationArea
} from '../controllers/cultivationArea.controller.js';

const router = express.Router();

router.get('/stats', protect, getCultivationStats);
router.get('/ledger-summary', protect, ledgerSummary);
router.get('/', protect, getCultivationAreas);
router.get('/:id', protect, getCultivationAreaById);
router.post('/', protect, limitImageUploads(1), uploadCultivationImage, createCultivationArea);
router.put('/:id', protect, limitImageUploads(1), uploadCultivationImage, updateCultivationArea);
router.patch('/:id/archive', protect, archiveCultivationArea);

export default router;
