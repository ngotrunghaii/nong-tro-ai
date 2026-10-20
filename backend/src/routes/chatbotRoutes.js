import express from 'express';
import { handleAskChatbot } from '../controllers/chatbotController.js';
import { protect } from '../middleware/authMiddleware.js';

import { chatRateLimit } from '../middleware/chatbotLimits.js';

const router = express.Router();

router.post('/ask', protect, chatRateLimit, handleAskChatbot);

export default router;
