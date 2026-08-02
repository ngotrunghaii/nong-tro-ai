import express from 'express';
import { handleAskChatbot } from '../controllers/chatbotController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/ask', protect, handleAskChatbot);

export default router;
