import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createExpense, getExpenses, updateExpense, archiveExpense } from '../controllers/expense.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/:cultivationAreaId/expenses', protect, createExpense);
router.get('/:cultivationAreaId/expenses', protect, getExpenses);
router.put('/:cultivationAreaId/expenses/:expenseId', protect, updateExpense);
router.patch('/:cultivationAreaId/expenses/:expenseId/archive', protect, archiveExpense);

export default router;
