import { draftSubmissionStatus } from '../utils/draftSubmissionStatus.js';
import Expense from '../models/Expense.js';
import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createExpense, getExpenses, getExpenseById, updateExpense, archiveExpense } from '../controllers/expense.controller.js';

const router = express.Router({ mergeParams: true });

router.get('/:cultivationAreaId/expenses/submissions/:submissionKey', protect, draftSubmissionStatus(Expense, 'EXPENSE'));

router.post('/:cultivationAreaId/expenses', protect, createExpense);
router.get('/:cultivationAreaId/expenses', protect, getExpenses);
router.get('/:cultivationAreaId/expenses/:expenseId', protect, getExpenseById);
router.put('/:cultivationAreaId/expenses/:expenseId', protect, updateExpense);
router.patch('/:cultivationAreaId/expenses/:expenseId/archive', protect, archiveExpense);

export default router;
