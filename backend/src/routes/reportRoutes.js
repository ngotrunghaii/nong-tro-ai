import express from 'express';
import { getSummaryReport, getDetailsReport } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/summary', getSummaryReport);
router.get('/details', getDetailsReport);

export default router;
