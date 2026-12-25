import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import CultivationArea from '../models/CultivationArea.js';
import mongoose from 'mongoose';

// API date filters are optional calendar dates in YYYY-MM-DD format.
const validateDateRange = (dateFrom, dateTo) => {
  for (const [field, value] of [['dateFrom', dateFrom], ['dateTo', dateTo]]) {
    if (value === undefined || value === '') continue;
    const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const year = match && Number(match[1]);
    const month = match && Number(match[2]);
    const day = match && Number(match[3]);
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const monthDays = month === 2 ? (leapYear ? 29 : 28) : ([4, 6, 9, 11].includes(month) ? 30 : 31);
    if (!match || match[0] !== value || year < 1 || month < 1 || month > 12 || day < 1 || day > monthDays) {
      const err = new Error(`${field === 'dateFrom' ? 'Ngày bắt đầu' : 'Ngày kết thúc'} không hợp lệ. Vui lòng dùng định dạng yyyy-MM-dd.`);
      err.statusCode = 400;
      throw err;
    }
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    const err = new Error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
    err.statusCode = 400;
    throw err;
  }
};

export const getSummaryReportData = async ({ userId, cultivationAreaId, dateFrom, dateTo }) => {
  validateDateRange(dateFrom, dateTo);
  const matchFilter = {
    user: new mongoose.Types.ObjectId(userId),
    archivedAt: null,
  };

  if (cultivationAreaId && cultivationAreaId !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      const err = new Error('ID khu canh tác không hợp lệ.');
      err.statusCode = 400;
      throw err;
    }
    // Validate that the cultivation area belongs to the user and is not archived
    const area = await CultivationArea.findOne({
      _id: cultivationAreaId,
      user: userId,
      archivedAt: null,
      status: { $ne: 'archived' },
    });
    if (!area) {
      const err = new Error('Khu canh tác không tồn tại hoặc bạn không có quyền truy cập.');
      err.statusCode = 404;
      throw err;
    }
    matchFilter.cultivationArea = new mongoose.Types.ObjectId(cultivationAreaId);
  } else {
    const activeAreaIds = await CultivationArea.distinct('_id', {
      user: new mongoose.Types.ObjectId(userId),
      archivedAt: null,
      status: { $ne: 'archived' },
    });
    matchFilter.cultivationArea = { $in: activeAreaIds };
  }

  // Handle Date Filters
  let expenseDateFilter = {};
  let harvestDateFilter = {};
  if (dateFrom || dateTo) {
    if (dateFrom && String(dateFrom).trim() !== '') {
      const start = new Date(dateFrom);
      start.setUTCHours(0, 0, 0, 0);
      expenseDateFilter.$gte = start;
      harvestDateFilter.$gte = start;
    }
    if (dateTo && String(dateTo).trim() !== '') {
      const end = new Date(dateTo);
      end.setUTCHours(23, 59, 59, 999);
      expenseDateFilter.$lte = end;
      harvestDateFilter.$lte = end;
    }
  }

  const expenseMatch = { ...matchFilter };
  if (Object.keys(expenseDateFilter).length > 0) expenseMatch.expenseDate = expenseDateFilter;

  const harvestMatch = { ...matchFilter };
  if (Object.keys(harvestDateFilter).length > 0) harvestMatch.harvestDate = harvestDateFilter;

  // Run aggregations concurrently
  const [expenseSummary, harvestSummary, expenseCategories, recentExpenses, recentHarvests] = await Promise.all([
    // 1. Expense Summary
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$expenseDate" } },
          total: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),

    // 2. Harvest Summary
    Harvest.aggregate([
      { $match: harvestMatch },
      {
        $group: {
          _id: "$unit",
          totalRevenue: {
            $sum: {
              $ifNull: ["$totalRevenue", { $multiply: ["$quantity", "$unitPrice"] }]
            }
          },
          totalQuantity: { $sum: "$quantity" },
          count: { $sum: 1 }
        }
      }
    ]),

    // 3. Expense Categories Structure
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" }
        }
      },
      { $sort: { total: -1 } }
    ]),

    // 4. Recent Expenses
    Expense.find(expenseMatch).sort({ expenseDate: -1, createdAt: -1, _id: 1 }).limit(5).populate('cultivationArea', 'name').lean(),

    // 5. Recent Harvests
    Harvest.find(harvestMatch).sort({ harvestDate: -1, createdAt: -1, _id: 1 }).limit(5).populate('cultivationArea', 'name').lean()
  ]);

  // Aggregate results
  let totalExpenses = 0;
  let expenseCount = 0;
  const monthlyExpenses = {};

  expenseSummary.forEach(item => {
    totalExpenses += item.total;
    expenseCount += item.count;
    monthlyExpenses[item._id] = item.total;
  });

  let totalRevenue = 0;
  let harvestCount = 0;
  const harvestQuantities = [];

  harvestSummary.forEach(item => {
    totalRevenue += item.totalRevenue;
    harvestCount += item.count;
    if (item.totalQuantity > 0) {
      harvestQuantities.push({
        unit: item._id || 'kg',
        quantity: item.totalQuantity
      });
    }
  });

  const projectedProfit = totalRevenue - totalExpenses;

  // Map Expense Categories
  const categoryNames = {
    fertilizer: 'Phân bón',
    pesticide: 'Thuốc BVTV',
    seed: 'Giống cây trồng',
    labor: 'Nhân công',
    irrigation: 'Tưới tiêu',
    fuel: 'Nhiên liệu',
    equipment: 'Thiết bị',
    rent: 'Thuê đất / thuê máy',
    maintenance: 'Bảo trì',
    transport: 'Vận chuyển',
    other: 'Khác',
  };

  const formattedCategories = expenseCategories.map(cat => ({
    category: categoryNames[cat._id] || cat._id || 'Khác',
    amount: cat.total,
    percentage: totalExpenses > 0 ? Number(((cat.total / totalExpenses) * 100).toFixed(2)) : 0
  }));

  // Build Monthly Comparison
  // We need to fetch harvest monthly data separately because we grouped by unit in the previous query to get quantity totals.
  const harvestMonthly = await Harvest.aggregate([
    { $match: harvestMatch },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$harvestDate" } },
        totalRevenue: {
          $sum: {
            $ifNull: ["$totalRevenue", { $multiply: ["$quantity", "$unitPrice"] }]
          }
        }
      }
    }
  ]);

  const monthlyRevenues = {};
  harvestMonthly.forEach(item => {
    monthlyRevenues[item._id] = item.totalRevenue;
  });

  // Combine months
  const allMonths = new Set([...Object.keys(monthlyExpenses), ...Object.keys(monthlyRevenues)]);
  const monthlyComparison = Array.from(allMonths).sort().map(month => ({
    month,
    expenses: monthlyExpenses[month] || 0,
    revenue: monthlyRevenues[month] || 0
  }));

  return {
    filters: {
      cultivationAreaId: cultivationAreaId || null,
      dateFrom: dateFrom || null,
      dateTo: dateTo || null
    },
    summary: {
      totalExpenses,
      totalRevenue,
      projectedProfit,
      expenseCount,
      harvestCount
    },
    harvestQuantities,
    monthlyComparison,
    expenseCategories: formattedCategories,
    recentExpenses,
    recentHarvests
  };
};

export const getDetailsReportData = async ({ userId, cultivationAreaId, dateFrom, dateTo, type = 'expense', page = 1, limit = 10 }) => {
  validateDateRange(dateFrom, dateTo);
  if (type !== 'expense' && type !== 'harvest') {
    const err = new Error('Type không hợp lệ. Phải là "expense" hoặc "harvest".');
    err.statusCode = 400;
    throw err;
  }

  const parsedPage = typeof page === 'number' ? page : (/^\d+$/.test(String(page)) ? Number(page) : NaN);
  const parsedLimit = typeof limit === 'number' ? limit : (/^\d+$/.test(String(limit)) ? Number(limit) : NaN);
  if (!Number.isInteger(parsedPage) || parsedPage < 1 || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 500) {
    const err = new Error('Tham số phân trang không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  const matchFilter = {
    user: new mongoose.Types.ObjectId(userId),
    archivedAt: null,
  };

  if (cultivationAreaId && cultivationAreaId !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      const err = new Error('ID khu canh tác không hợp lệ.');
      err.statusCode = 400;
      throw err;
    }
    const area = await CultivationArea.findOne({
      _id: cultivationAreaId,
      user: userId,
      archivedAt: null,
      status: { $ne: 'archived' },
    });
    if (!area) {
      const err = new Error('Khu canh tác không tồn tại hoặc bạn không có quyền truy cập.');
      err.statusCode = 404;
      throw err;
    }
    matchFilter.cultivationArea = new mongoose.Types.ObjectId(cultivationAreaId);
  } else {
    const activeAreaIds = await CultivationArea.distinct('_id', {
      user: new mongoose.Types.ObjectId(userId),
      archivedAt: null,
      status: { $ne: 'archived' },
    });
    matchFilter.cultivationArea = { $in: activeAreaIds };
  }

  let dateFilter = {};
  if (dateFrom || dateTo) {
    if (dateFrom && String(dateFrom).trim() !== '') {
      const start = new Date(dateFrom);
      start.setUTCHours(0, 0, 0, 0);
      dateFilter.$gte = start;
    }
    if (dateTo && String(dateTo).trim() !== '') {
      const end = new Date(dateTo);
      end.setUTCHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
  }

  const skip = (parsedPage - 1) * parsedLimit;

  if (type === 'expense') {
    if (Object.keys(dateFilter).length > 0) matchFilter.expenseDate = dateFilter;

    const [data, total] = await Promise.all([
      Expense.find(matchFilter)
        .sort({ expenseDate: -1, createdAt: -1, _id: 1 })
        .skip(skip)
        .limit(parsedLimit)
        .populate('cultivationArea', 'name')
        .lean(),
      Expense.countDocuments(matchFilter)
    ]);
    return {
      type: 'expense',
      data,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  }

  if (Object.keys(dateFilter).length > 0) matchFilter.harvestDate = dateFilter;

  const [data, total] = await Promise.all([
    Harvest.find(matchFilter)
      .sort({ harvestDate: -1, createdAt: -1, _id: 1 })
      .skip(skip)
      .limit(parsedLimit)
      .populate('cultivationArea', 'name')
      .lean(),
    Harvest.countDocuments(matchFilter)
  ]);
  return {
    type: 'harvest',
    data,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit)
    }
  };
};
