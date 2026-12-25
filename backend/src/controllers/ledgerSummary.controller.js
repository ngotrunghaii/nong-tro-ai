import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import { escapeLedgerSearch, validateLedgerQuery } from '../utils/ledgerValidation.js';

// Choose today's calendar month in Vietnam. Ledger dates use the UTC boundaries of /reports/summary.
export function ledgerMonths(now) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: 'numeric',
  }).formatToParts(now);
  const year = Number(parts.find(p => p.type === 'year').value);
  const month = Number(parts.find(p => p.type === 'month').value);
  return Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(year, month - 6 + i, 1)).toISOString().slice(0, 7));
}

async function summarize(model, filter, q, party, date, amount, months) {
  const match = { ...filter };
  if (q) {
    const pattern = escapeLedgerSearch(q);
    match.$or = ['title', party, 'note'].map(field => ({
      [field]: { $regex: pattern, $options: 'i' },
    }));
  }

  const start = new Date(months[0] + '-01T00:00:00Z');
  const end = new Date(months.at(-1) + '-01T00:00:00Z');
  end.setUTCMonth(end.getUTCMonth() + 1);
  const [result] = await model.aggregate([
    { $match: match },
    { $facet: {
      totals: [{ $group: { _id: '$cultivationArea', total: { $sum: amount } } }],
      monthly: [
        { $match: { [date]: { $gte: start, $lt: end } } },
        { $group: {
          _id: { area: '$cultivationArea', month: { $dateToString: { format: '%Y-%m', date: '$' + date } } },
          total: { $sum: amount },
        } },
      ],
    } },
  ]);
  const totals = new Map(result.totals.map(row => [String(row._id), row.total]));
  const monthly = new Map(result.monthly.map(row => [row._id.area + ':' + row._id.month, row.total]));
  return { totals, monthly };
}

export async function getLedgerSummary(userId, q, now = new Date()) {
  const user = new mongoose.Types.ObjectId(userId);
  const ids = await CultivationArea.distinct('_id', { user, archivedAt: null, status: { $ne: 'archived' } });
  if (!ids.length) return [];
  const filter = { user, cultivationArea: { $in: ids }, archivedAt: null };
  const months = ledgerMonths(now);
  const revenue = { $ifNull: ['$totalRevenue', { $multiply: ['$quantity', '$unitPrice'] }] };
  const [expenses, harvests] = await Promise.all([
    summarize(Expense, filter, q, 'supplier', 'expenseDate', '$amount', months),
    summarize(Harvest, filter, q, 'buyer', 'harvestDate', revenue, months),
  ]);

  return ids.map(String).map(id => ({
    id,
    totalExpenses: expenses.totals.get(id) ?? 0,
    totalRevenue: harvests.totals.get(id) ?? 0,
    monthlyComparison: months.map(month => ({
      month,
      expenses: expenses.monthly.get(id + ':' + month) ?? 0,
      revenue: harvests.monthly.get(id + ':' + month) ?? 0,
    })),
  }));
}

export async function ledgerSummary(req, res, next) {
  try {
    const error = validateLedgerQuery(req.query);
    if (error) return res.status(400).json({ success: false, message: error });
    const areas = await getLedgerSummary(req.user._id, req.query.q);
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data: { areas } });
  } catch (error) {
    next(error);
  }
}
