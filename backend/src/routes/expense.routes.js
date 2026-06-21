import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createExpense, getExpenses } from '../controllers/expense.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/expenses', protect, createExpense);
router.get('/:cultivationAreaId/expenses', protect, getExpenses);

export default router;
