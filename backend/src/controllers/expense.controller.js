import { searchFilter } from '../utils/searchPattern.js';
import { withDraftCreation } from '../utils/draftSubmission.js';
import { validateLedgerBody, validateLedgerQuery, ledgerDateEnd } from '../utils/ledgerValidation.js';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import CultivationArea from '../models/CultivationArea.js';
import { validateSeasonRelation } from '../utils/seasonRelation.js';
import { checkArchiveVersion, checkRecordVersion, isRecordConflict, RECORD_CONFLICT_MESSAGE } from '../utils/recordVersion.js';
import { parseMoneyValue } from '../utils/moneyValidation.js';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
} from '../models/Expense.js';

// ─── Shared helpers ───────────────────────────────────────────────────────────

/**
 * Verify cultivation area belongs to user and is not archived.
 * Sends a response and returns null on failure; returns area doc on success.
 */
const verifyCultivationArea = async (res, cultivationAreaId, userId) => {
  const area = await CultivationArea.findById(cultivationAreaId);
  if (!area || area.user.toString() !== userId.toString()) {
    res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    return null;
  }
  if (area.status === 'archived' || area.archivedAt) {
    res.status(400).json({ success: false, message: 'Khu canh tác đã lưu trữ.' });
    return null;
  }
  return area;
};

/**
 * Verify expense belongs to user + cultivationArea and is not archived.
 * Sends a 404 response and returns null on failure; returns expense doc on success.
 */
const verifyExpense = async (res, expenseId, cultivationAreaId, userId) => {
  const expense = await Expense.findById(expenseId);
  if (
    !expense ||
    expense.user.toString() !== userId.toString() ||
    expense.cultivationArea.toString() !== cultivationAreaId.toString() ||
    expense.archivedAt !== null
  ) {
    res.status(404).json({ success: false, message: 'Chi phí không tồn tại.' });
    return null;
  }
  return expense;
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * @desc    Create a new expense for a specific cultivation area
 * @route   POST /api/cultivation-areas/:cultivationAreaId/expenses
 * @access  Private
 */
export const createExpense = withDraftCreation(Expense, 'EXPENSE', async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const bodyError = validateLedgerBody(req.body, { dateField: 'expenseDate', textFields: ["title","supplier","note"], partial: false });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    const cultivationArea = await CultivationArea.findById(cultivationAreaId);

    if (!cultivationArea) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }
    if (cultivationArea.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Không có quyền truy cập khu canh tác này.' });
    }
    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({ success: false, message: 'Không thể thêm chi phí vào khu canh tác đã lưu trữ.' });
    }

    const { title, category, amount, currency, expenseDate, paymentStatus, paymentMethod, supplier, note, season, seasonId } = req.body;

    const parsedAmount = parseMoneyValue(amount);
    if (parsedAmount.error) {
      return res.status(400).json({ success: false, message: parsedAmount.error });
    }

    const selectedSeason = await validateSeasonRelation({
      seasonId: seasonId !== undefined ? seasonId : season,
      cultivationAreaId,
      userId,
    });
    if (selectedSeason.error) {
      return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
    }

    const expense = new Expense({
      ...(req.draftSubmission ? { _id: req.draftSubmission.recordId } : {}),
      user: userId,
      cultivationArea: cultivationAreaId,
      season: selectedSeason.value,
      title,
      category,
      amount: parsedAmount.value,
      currency: currency || 'VND',
      expenseDate,
      paymentStatus: paymentStatus || 'paid',
      paymentMethod: paymentMethod || 'cash',
      supplier: supplier || '',
      note: note || '',
    });

    await expense.save();

    return res.status(201).json({
      success: true,
      message: 'Tạo chi phí thành công.',
      data: expense.toJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: ' + messages.join(', ') });
    }
    next(error);
  }
});

/**
 * @desc    Get expenses for a specific cultivation area
 * @route   GET /api/cultivation-areas/:cultivationAreaId/expenses
 * @access  Private
 */
export const getExpenses = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const queryError = validateLedgerQuery(req.query);
    if (queryError) return res.status(400).json({ success: false, message: queryError });

    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    const cultivationArea = await CultivationArea.findById(cultivationAreaId);

    if (!cultivationArea) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }
    if (cultivationArea.user.toString() !== userId.toString()) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }
    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({ success: false, message: 'Khu canh tác đã lưu trữ.' });
    }

    const { page = 1, limit = 10, category, paymentStatus, fromDate, toDate, q, seasonId, season } = req.query;

    const query = { user: userId, cultivationArea: cultivationAreaId, archivedAt: null };

    if (category) query.category = category;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    const filterSeason = seasonId || season;
    if (filterSeason) query.season = filterSeason;
    if (fromDate || toDate) {
      query.expenseDate = {};
      if (fromDate) query.expenseDate.$gte = new Date(fromDate);
      if (toDate) query.expenseDate.$lte = ledgerDateEnd(toDate);
    }
    Object.assign(query, searchFilter(q, ['title', 'supplier', 'note']));

    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const limitNumber = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNumber - 1) * limitNumber;

    const [items, totalItems] = await Promise.all([
      Expense.find(query)
        .sort({ expenseDate: -1, createdAt: -1, _id: -1 }) // the ID keeps equal dates in one order across pages
        .skip(skip)
        .limit(limitNumber)
        .populate('season', 'name seasonCode cropType status'),
      Expense.countDocuments(query),
    ]);

    const aggQuery = { ...query };
    aggQuery.user = new mongoose.Types.ObjectId(userId);
    if (mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      aggQuery.cultivationArea = new mongoose.Types.ObjectId(cultivationAreaId);
    }
    if (aggQuery.season && mongoose.Types.ObjectId.isValid(aggQuery.season)) {
      aggQuery.season = new mongoose.Types.ObjectId(aggQuery.season);
    }

    const totalAmountAgg = await Expense.aggregate([
      { $match: aggQuery },
      { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
    ]);
    const totalAmount = totalAmountAgg.length > 0 ? totalAmountAgg[0].totalAmount : 0;

    const totalPages = Math.ceil(totalItems / limitNumber);

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách chi phí thành công.',
      data: {
        items: items.map((item) => item.toJSON()),
        summary: { totalAmount, totalItems },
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

/**
 * @desc    Get one expense (reload the latest data while editing)
 * @route   GET /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId
 * @access  Private
 */
export const getExpenseById = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const { cultivationAreaId, expenseId } = req.params;
    const area = await verifyCultivationArea(res, cultivationAreaId, req.user._id);
    if (!area) return;
    const expense = await verifyExpense(res, expenseId, cultivationAreaId, req.user._id);
    if (!expense) return;
    return res.status(200).json({ success: true, message: 'Lấy chi phí thành công.', data: expense.toJSON() });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an expense
 * @route   PUT /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId
 * @access  Private
 */
export const updateExpense = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const bodyError = validateLedgerBody(req.body, { dateField: 'expenseDate', textFields: ["title","supplier","note"], partial: true });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

    const { cultivationAreaId, expenseId } = req.params;
    const userId = req.user._id;

    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    const expense = await verifyExpense(res, expenseId, cultivationAreaId, userId);
    if (!expense) return;

    const versionError = checkRecordVersion(expense, req.body.version);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

    // Only allow these fields — never user / cultivationArea / archivedAt
    const { title, category, amount, expenseDate, paymentStatus, paymentMethod, supplier, note } = req.body;

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Tiêu đề phải có ít nhất 2 ký tự.' });
      }
      expense.title = title.trim();
    }

    if (category !== undefined) {
      if (!EXPENSE_CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: 'Hạng mục không hợp lệ.' });
      }
      expense.category = category;
    }

    if (amount !== undefined) {
      const parsedAmount = parseMoneyValue(amount);
      if (parsedAmount.error) {
        return res.status(400).json({ success: false, message: parsedAmount.error });
      }
      expense.amount = parsedAmount.value;
    }

    if (expenseDate !== undefined) {
      if (!expenseDate) {
        return res.status(400).json({ success: false, message: 'Ngày chi không được để trống.' });
      }
      expense.expenseDate = new Date(expenseDate);
    }

    if (paymentStatus !== undefined) {
      if (!PAYMENT_STATUSES.includes(paymentStatus)) {
        return res.status(400).json({ success: false, message: 'Trạng thái thanh toán không hợp lệ.' });
      }
      expense.paymentStatus = paymentStatus;
    }

    if (paymentMethod !== undefined) {
      if (!PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ.' });
      }
      expense.paymentMethod = paymentMethod;
    }

    if (supplier !== undefined) expense.supplier = supplier;
    if (note !== undefined) expense.note = note;
    if (req.body.season !== undefined || req.body.seasonId !== undefined) {
      const selectedSeason = await validateSeasonRelation({
        seasonId: req.body.seasonId !== undefined ? req.body.seasonId : req.body.season,
        cultivationAreaId,
        userId,
      });
      if (selectedSeason.error) {
        return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
      }
      expense.season = selectedSeason.value;
    }

    await expense.save();

    return res.status(200).json({
      success: true,
      message: 'Cập nhật chi phí thành công.',
      data: expense.toJSON(),
    });
  } catch (error) {
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: ' + messages.join(', ') });
    }
    next(error);
  }
};

/**
 * @desc    Soft-delete (archive) an expense
 * @route   PATCH /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId/archive
 * @access  Private
 */
export const archiveExpense = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const { cultivationAreaId, expenseId } = req.params;
    const userId = req.user._id;

    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    const expense = await verifyExpense(res, expenseId, cultivationAreaId, userId);
    if (!expense) return;

    const versionError = checkArchiveVersion(expense, req.body);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

    expense.archivedAt = new Date();
    await expense.save();

    return res.status(200).json({
      success: true,
      message: 'Xóa chi phí thành công.',
      data: expense.toJSON(),
    });
  } catch (error) {
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
    next(error);
  }
};
