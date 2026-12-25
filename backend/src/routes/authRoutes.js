import express from 'express';
import { registerUser, loginUser, getUserProfile, updateUserProfile, changePassword, forgotPassword, resetPassword, forgotPasswordPhone, resetPasswordPhone } from '../controllers/authController.js';
import { googleLogin, linkGoogleAccount } from '../controllers/googleAuthController.js';
import { protect } from '../middleware/authMiddleware.js';
import { googleLinkLimits, loginLimits, registerLimits } from '../middleware/authLimits.js';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { limitImageUploads } from '../middlewares/imageUploadLimit.js';
import { MAX_AVATAR_BYTES, AVATAR_SIZE_MESSAGE } from '../utils/profileAvatar.js';

const router = express.Router();

const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

const profileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
  fieldNameSize: 100, fieldNestingDepth: 8, fieldArrayIndexLimit: 1000,
    fileSize: MAX_AVATAR_BYTES + 1, // Multer flags the stream at >= limit; allow the inclusive 5 MiB boundary.
    files: 1, fields: 10, fieldSize: 16 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (!allowedMimes.includes(file.mimetype)) {
      const err = new Error('Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPEG, PNG hoặc WebP.');
      err.status = 400;
      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }
    cb(null, true);
  },
});

const handleProfileUpload = (req, res, next) => {
  profileUpload.single('avatar')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: AVATAR_SIZE_MESSAGE,
          errors: null,
        });
      }
      if (err.code === 'INVALID_FILE_TYPE' || err.status === 400) {
        return res.status(400).json({
          success: false,
          message: err.message || 'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPEG, PNG hoặc WebP.',
          errors: null,
        });
      }
      if (err instanceof multer.MulterError) {
        return res.status(400).json({
          success: false,
          message: 'Lỗi tải lên tệp: ' + err.message,
          errors: null,
        });
      }
      if (/^(Unexpected end of (?:form|file)|Malformed part header)$/.test(err.message)) {
        return res.status(400).json({ success: false, message: 'Invalid multipart input.', errors: null });
      }
      return next(err);
    }
    next();
  });
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: { success: false, message: 'Bạn đã thực hiện quá nhiều yêu cầu, vui lòng thử lại sau.' },
});

const googleLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Rural households often share one public IP
  message: { success: false, message: 'Bạn đã thử đăng nhập Google quá nhiều lần, vui lòng thử lại sau.' },
});

router.post('/register', registerLimits, registerUser);
router.post('/login', loginLimits, loginUser);
router.post('/google', googleLimiter, googleLogin);
router.post('/google/link', googleLinkLimits, linkGoogleAccount); // shares the password-attempt limits
router.get('/me', protect, getUserProfile);
router.patch('/profile', protect, limitImageUploads(1), handleProfileUpload, updateUserProfile);
router.patch('/change-password', protect, authLimiter, changePassword);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);
router.post('/forgot-password-phone', authLimiter, forgotPasswordPhone);
router.post('/reset-password-phone', authLimiter, resetPasswordPhone);

export default router;
