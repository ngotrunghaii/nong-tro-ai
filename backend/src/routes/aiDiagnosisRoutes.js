import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  createDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  deleteDiagnosis,
  getHealth,
} from '../controllers/aiDiagnosisController.js';
import { protect } from '../middleware/authMiddleware.js';
import { limitImageUploads } from '../middlewares/imageUploadLimit.js';
import { uploadAiDiagnosisImages } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 giờ
  keyGenerator: req => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  max: 10, // Tối đa 10 lần chẩn đoán/giờ
  message: { success: false, message: 'Bạn đã đạt giới hạn gọi AI. Vui lòng thử lại sau 1 giờ.' },
});

// POST /api/ai-diagnosis  — upload ảnh + tạo chẩn đoán
// GET  /api/ai-diagnosis  — lấy lịch sử chẩn đoán
router.route('/')
  .post(protect, limitImageUploads(3), aiLimiter, uploadAiDiagnosisImages, createDiagnosis)
  .get(protect, getDiagnoses);

// GET /api/ai-diagnosis/health — kiểm tra trạng thái AI Vision
router.get('/health', protect, getHealth);

// GET    /api/ai-diagnosis/:id — xem chi tiết
// DELETE /api/ai-diagnosis/:id — soft delete
// PATCH  /api/ai-diagnosis/:id/archive — soft delete (khớp API_SPEC.md)
router.route('/:id')
  .get(protect, getDiagnosisById)
  .delete(protect, deleteDiagnosis);

router.patch('/:id/archive', protect, deleteDiagnosis);

export default router;
