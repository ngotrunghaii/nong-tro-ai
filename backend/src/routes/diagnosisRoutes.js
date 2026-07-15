import express from 'express';
import {
  createDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  archiveDiagnosis,
  getHealth
} from '../controllers/diagnosisController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadAiDiagnosisImages } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, uploadAiDiagnosisImages, createDiagnosis)
  .get(protect, getDiagnoses);

router.route('/health')
  .get(protect, getHealth);

router.route('/:id')
  .get(protect, getDiagnosisById);

router.route('/:id/archive')
  .patch(protect, archiveDiagnosis);

export default router;
