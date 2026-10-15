import express from 'express';
import { registerUser, loginUser, getUserProfile, updateUserProfile, changePassword, forgotPassword, resetPassword, forgotPasswordPhone, resetPasswordPhone } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import rateLimit from 'express-rate-limit';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: { success: false, message: 'Bạn đã thực hiện quá nhiều yêu cầu, vui lòng thử lại sau.' },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: { success: false, message: 'Bạn đã thử đăng nhập quá nhiều lần, vui lòng thử lại sau.' },
});

router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);
router.get('/me', protect, getUserProfile);
router.patch('/profile', protect, upload.single('avatar'), updateUserProfile);
router.patch('/change-password', protect, authLimiter, changePassword);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);
router.post('/forgot-password-phone', authLimiter, forgotPasswordPhone);
router.post('/reset-password-phone', authLimiter, resetPasswordPhone);

export default router;
