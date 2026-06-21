import Expense from '../models/Expense.js';
import CultivationArea from '../models/CultivationArea.js';

/**
 * @desc    Create a new expense for a specific cultivation area
 * @route   POST /api/cultivation-areas/:cultivationAreaId/expenses
 * @access  Private
 */
export const createExpense = async (req, res, next) => {
  try {
    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const cultivationArea = await CultivationArea.findById(cultivationAreaId);

    if (!cultivationArea) {
      return res.status(404).json({
        success: false,
        message: 'Khu canh tác không tồn tại.',
      });
    }

    if (cultivationArea.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập khu canh tác này.',
      });
    }

    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({
        success: false,
        message: 'Không thể thêm chi phí vào khu canh tác đã lưu trữ.',
      });
    }

    // 2. Extract fields from body
    // Do not take user or cultivationArea from body
    const {
      title,
      category,
      amount,
      currency,
      expenseDate,
      paymentStatus,
      paymentMethod,
      supplier,
      note,
    } = req.body;

    // 3. Create expense
    const expense = new Expense({
      user: userId,
      cultivationArea: cultivationAreaId,
      title,
      category,
      amount,
      currency: currency || 'VND',
      expenseDate,
      paymentStatus: paymentStatus || 'paid',
      paymentMethod: paymentMethod || 'cash',
      supplier: supplier || '',
      note: note || '',
    });

    await expense.save();

    res.status(201).json({
      success: true,
      message: 'Tạo chi phí thành công.',
      data: expense.toJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ: ' + messages.join(', '),
      });
    }
    next(error);
  }
};
