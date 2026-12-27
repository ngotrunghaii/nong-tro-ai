import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getNotifications, markAllRead, markRead } from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', protect, getNotifications);
router.post('/read', protect, markRead);
router.post('/read-all', protect, markAllRead);

export default router;
