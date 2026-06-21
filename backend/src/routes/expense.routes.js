import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createExpense } from '../controllers/expense.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/expenses', protect, createExpense);

export default router;
