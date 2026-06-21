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

/**
 * @desc    Get expenses for a specific cultivation area
 * @route   GET /api/cultivation-areas/:cultivationAreaId/expenses
 * @access  Private
 */
export const getExpenses = async (req, res, next) => {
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
      return res.status(404).json({
        success: false,
        message: 'Khu canh tác không tồn tại.',
      }); // Changed to 404 per requirement 4: "Nếu khu canh tác không tồn tại hoặc không thuộc user, trả 404 với message tiếng Việt rõ ràng."
    }

    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({
        success: false,
        message: 'Khu canh tác đã lưu trữ.',
      });
    }

    // 2. Build query
    const {
      page = 1,
      limit = 10,
      category,
      paymentStatus,
      fromDate,
      toDate,
      q
    } = req.query;

    const query = {
      user: userId,
      cultivationArea: cultivationAreaId,
      archivedAt: null,
    };

    if (category) query.category = category;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    
    if (fromDate || toDate) {
      query.expenseDate = {};
      if (fromDate) query.expenseDate.$gte = new Date(fromDate);
      if (toDate) query.expenseDate.$lte = new Date(toDate);
    }

    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { supplier: { $regex: q, $options: 'i' } },
        { note: { $regex: q, $options: 'i' } },
      ];
    }

    // 3. Execute query with pagination
    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = parseInt(limit, 10) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    const [items, totalItems] = await Promise.all([
      Expense.find(query)
        .sort({ expenseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Expense.countDocuments(query),
    ]);

    // 4. Calculate total amount
    const totalAmountAgg = await Expense.aggregate([
      { $match: query },
      { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
    ]);
    const totalAmount = totalAmountAgg.length > 0 ? totalAmountAgg[0].totalAmount : 0;

    const totalPages = Math.ceil(totalItems / limitNumber);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách chi phí thành công.',
      data: {
        items: items.map(item => item.toJSON()),
        summary: {
          totalAmount,
          totalItems,
        },
        pagination: {
          page: pageNumber,
          limit: limitNumber,
          totalItems,
          totalPages,
          hasNextPage: pageNumber < totalPages,
          hasPrevPage: pageNumber > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
