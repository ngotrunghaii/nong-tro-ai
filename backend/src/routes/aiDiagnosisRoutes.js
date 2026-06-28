import express from 'express';
import {
  createDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  deleteDiagnosis,
  getHealth,
} from '../controllers/aiDiagnosisController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadAiDiagnosisImages } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// POST /api/ai-diagnosis  — upload ảnh + tạo chẩn đoán
// GET  /api/ai-diagnosis  — lấy lịch sử chẩn đoán
router.route('/')
  .post(protect, uploadAiDiagnosisImages, createDiagnosis)
  .get(protect, getDiagnoses);

// GET /api/ai-diagnosis/health — kiểm tra trạng thái AI Vision
router.get('/health', protect, getHealth);

// GET    /api/ai-diagnosis/:id — xem chi tiết
// DELETE /api/ai-diagnosis/:id — soft delete
router.route('/:id')
  .get(protect, getDiagnosisById)
  .delete(protect, deleteDiagnosis);

export default router;
