import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';
import mongoose from 'mongoose';

const getPeriodLabel = (period) => {
  switch (period) {
    case 'month': return '1 tháng gần đây';
    case '3months': return '3 tháng gần đây';
    case '6months': return '6 tháng gần đây';
    case 'year': return '1 năm qua';
    case 'all': return 'Toàn thời gian';
    default: return 'Kỳ báo cáo tùy chỉnh';
  }
};

const getCategoryName = (cat) => {
  const map = {
    fertilizer: 'Phân bón',
    pesticide: 'Thuốc BVTV',
    seed: 'Giống cây',
    labor: 'Nhân công',
    irrigation: 'Tưới tiêu',
    fuel: 'Nhiên liệu',
    equipment: 'Thiết bị',
    rent: 'Thuê mướn',
    maintenance: 'Bảo trì',
    transport: 'Vận chuyển',
    other: 'Khác',
  };
  return map[cat] || 'Khác';
};

const getCropName = (crop) => {
  const map = {
    durian: 'Sầu riêng',
    rice: 'Lúa',
    cassava: 'Mì / Sắn',
    corn: 'Bắp',
    vegetable: 'Rau màu',
    fruit: 'Cây ăn quả',
    coffee: 'Cà phê',
    pepper: 'Hồ tiêu',
    other: 'Khác',
  };
  return map[crop] || crop;
};

export const generateOverviewReport = async ({ userId, period = '6months', cultivationAreaId, cropType, userFullName }) => {
  // 1. Calculate Date Filter
  const dateFilter = {};
  if (period !== 'all') {
    const now = new Date();
    const start = new Date();
    if (period === 'month') start.setMonth(now.getMonth() - 1);
    else if (period === '3months') start.setMonth(now.getMonth() - 3);
    else if (period === '6months') start.setMonth(now.getMonth() - 6);
    else if (period === 'year') start.setFullYear(now.getFullYear() - 1);
    dateFilter.$gte = start;
  }

  // 2. Fetch Cultivation Areas
  const matchCultivationArea = { user: new mongoose.Types.ObjectId(userId), status: { $ne: 'archived' } };
  if (cultivationAreaId && cultivationAreaId !== 'all') {
    matchCultivationArea._id = new mongoose.Types.ObjectId(cultivationAreaId);
  }
  if (cropType && cropType !== 'all') {
    matchCultivationArea.cropType = cropType;
  }
  
  const areas = await CultivationArea.find(matchCultivationArea).lean();
  
  const periodLabel = getPeriodLabel(period);

  // Empty state structure
  const emptyReport = {
    reportTitle: 'BÁO CÁO TỔNG QUAN CANH TÁC',
    generatedAt: new Date().toLocaleDateString('vi-VN'),
    generatedBy: userFullName || 'Nông dân',
    periodLabel: periodLabel,
    filters: {
      period: periodLabel,
      area: (cultivationAreaId && cultivationAreaId !== 'all') ? (areas[0]?.name || 'Khu canh tác đã chọn') : 'Tất cả khu canh tác',
      crop: (cropType && cropType !== 'all') ? getCropName(cropType) : 'Tất cả loại cây',
    },
    summary: 'Chưa có đủ dữ liệu để tổng hợp trong kỳ báo cáo này.',
    overview: [
      { title: 'Tổng chi phí', value: '0đ', trend: '0%', trendType: 'up', color: 'text-slate-600', footer: 'Chưa có khoản chi nào' },
      { title: 'Tổng thu hoạch', value: '0 kg', trend: '0%', trendType: 'up', color: 'text-slate-600', footer: 'Chưa có đợt thu hoạch' },
      { title: 'Doanh thu ước tính', value: '0đ', trend: '0%', trendType: 'up', color: 'text-slate-600', footer: 'Chưa có dữ liệu' },
      { title: 'Lợi nhuận tạm tính', value: '0đ', trend: '0%', trendType: 'up', color: 'text-slate-600', footer: 'Chưa có dữ liệu' }
    ],
    monthlyFinance: [],
    costStructure: [],
    areaPerformance: [],
    insights: [{ type: 'normal', priority: 'Thông tin', badgeClass: 'bg-slate-50 text-slate-700 border-slate-200', text: 'Chưa có dữ liệu chi tiết trong kỳ báo cáo.' }],
    notes: [
      'Dữ liệu được tổng hợp từ thông tin người dùng đã nhập vào hệ thống.',
      'Doanh thu và lợi nhuận là số liệu tạm tính phục vụ quản lý canh tác.',
      'Kết quả chẩn đoán AI chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.'
    ]
  };

  if (!areas.length) return emptyReport;

  const areaIds = areas.map(a => a._id);

  // 3. Prepare queries
  const expenseQuery = { user: new mongoose.Types.ObjectId(userId), cultivationArea: { $in: areaIds }, archivedAt: null };
  if (dateFilter.$gte) expenseQuery.expenseDate = dateFilter;

  const harvestQuery = { user: new mongoose.Types.ObjectId(userId), cultivationArea: { $in: areaIds }, archivedAt: null };
  if (dateFilter.$gte) harvestQuery.harvestDate = dateFilter;

  const logQuery = { user: new mongoose.Types.ObjectId(userId), cultivationArea: { $in: areaIds }, archivedAt: null };
  if (dateFilter.$gte) logQuery.activityDate = dateFilter;

  const aiQuery = { user: new mongoose.Types.ObjectId(userId), cultivationArea: { $in: areaIds }, archivedAt: null };
  if (dateFilter.$gte) aiQuery.createdAt = dateFilter;

  // 4. Fetch all data concurrently
  const [expenses, harvests, farmingLogCount, aiDiagnosisCount] = await Promise.all([
    Expense.find(expenseQuery).lean(),
    Harvest.find(harvestQuery).lean(),
    FarmingLog.countDocuments(logQuery),
    AiDiagnosis.countDocuments(aiQuery)
  ]);

  // 5. Calculate Overview Stats
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const expenseCount = expenses.length;

  const totalHarvestQuantity = harvests.reduce((sum, h) => {
    let qty = h.quantity;
    if (h.unit === 'ton') qty *= 1000;
    else if (h.unit === 'quintal') qty *= 100;
    return sum + qty;
  }, 0);
  const harvestCount = harvests.length;

  const estimatedRevenue = harvests.reduce((sum, h) => {
    return sum + (h.totalRevenue || (h.quantity * h.unitPrice) || 0);
  }, 0);

  const estimatedProfit = estimatedRevenue - totalExpense;

  // 6. Monthly Finance
  const monthlyMap = {}; // "YYYY-MM" -> { cost, revenue }
  expenses.forEach(e => {
    const d = new Date(e.expenseDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap[key]) monthlyMap[key] = { name: `T${d.getMonth() + 1}`, sortKey: key, cost: 0, revenue: 0 };
    monthlyMap[key].cost += e.amount;
  });
  harvests.forEach(h => {
    const d = new Date(h.harvestDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap[key]) monthlyMap[key] = { name: `T${d.getMonth() + 1}`, sortKey: key, cost: 0, revenue: 0 };
    monthlyMap[key].revenue += (h.totalRevenue || (h.quantity * h.unitPrice) || 0);
  });
  
  const monthlyFinance = Object.values(monthlyMap)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(item => ({
      name: item.name,
      cost: item.cost,
      revenue: item.revenue
    }));

  // 7. Cost Structure
  const costMap = {}; // category -> totalAmount
  expenses.forEach(e => {
    const cat = e.category || 'other';
    costMap[cat] = (costMap[cat] || 0) + e.amount;
  });

  const costStructureColors = ['#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0', '#f1f5f9', '#f8fafc'];
  const costStructure = Object.keys(costMap).map((cat, idx) => {
    const value = costMap[cat];
    const percent = totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0;
    return {
      name: getCategoryName(cat),
      value: percent,
      rawAmount: value,
      color: costStructureColors[idx % costStructureColors.length],
      note: ''
    };
  }).sort((a, b) => b.rawAmount - a.rawAmount);

  if (costStructure.length > 0 && costStructure[0].rawAmount > 0) {
    costStructure[0].note = 'Chiếm tỷ trọng cao nhất';
  }
  const finalCostStructure = costStructure.map(c => ({ name: c.name, value: c.value, color: c.color, note: c.note }));

  // 8. Area Performance
  const areaPerformance = areas.map(area => {
    const areaExpenses = expenses.filter(e => e.cultivationArea.toString() === area._id.toString());
    const areaHarvests = harvests.filter(h => h.cultivationArea.toString() === area._id.toString());

    const aTotalExpense = areaExpenses.reduce((sum, e) => sum + e.amount, 0);
    const aTotalHarvestQuantity = areaHarvests.reduce((sum, h) => sum + h.quantity, 0);
    const aEstimatedRevenue = areaHarvests.reduce((sum, h) => sum + (h.totalRevenue || (h.quantity * h.unitPrice) || 0), 0);
    const aEstimatedProfit = aEstimatedRevenue - aTotalExpense;

    let status = 'Bình thường';
    let statusColor = 'bg-slate-50 text-slate-700 border-slate-100';
    let note = '';

    if (areaHarvests.length > 0) {
      if (aEstimatedProfit > 0) {
        status = 'Hiệu quả tốt';
        statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-100';
        note = 'Đã có lợi nhuận';
      } else {
        status = 'Cần theo dõi';
        statusColor = 'bg-amber-50 text-amber-700 border-amber-100';
        note = 'Lợi nhuận âm';
      }
    } else {
      if (aTotalExpense > 5000000) {
        status = 'Chi phí cao';
        statusColor = 'bg-blue-50 text-blue-700 border-blue-100';
        note = 'Chưa thu hoạch, chi phí đáng kể';
      } else {
        status = 'Ổn định';
        statusColor = 'bg-blue-50 text-blue-700 border-blue-100';
        note = 'Đang phát triển';
      }
    }

    return {
      id: area._id,
      name: area.name,
      crop: getCropName(area.cropType),
      area: `${area.areaSizeM2.toLocaleString('vi-VN')} m²`,
      cost: `${aTotalExpense.toLocaleString('vi-VN')}đ`,
      harvest: areaHarvests.length > 0 ? `${aTotalHarvestQuantity} (đợt: ${areaHarvests.length})` : '0',
      profit: `${aEstimatedProfit.toLocaleString('vi-VN')}đ`,
      status,
      statusColor,
      note
    };
  });

  // 9. Generate Insights
  const insights = [];
  if (totalExpense === 0) {
    insights.push({
      type: 'normal',
      priority: 'Bình thường',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      text: 'Chưa có dữ liệu chi phí trong kỳ báo cáo.'
    });
  }
  if (estimatedRevenue === 0 && totalExpense > 0) {
    insights.push({
      type: 'warning',
      priority: 'Cần theo dõi',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      text: 'Chưa có dữ liệu doanh thu đủ để tính lợi nhuận, vui lòng cập nhật thu hoạch.'
    });
  }
  
  if (costStructure.length > 0 && costStructure[0].rawAmount > 0) {
    insights.push({
      type: 'warning',
      priority: 'Chú ý',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      text: `Chi phí ${costStructure[0].name.toLowerCase()} đang chiếm tỷ trọng cao nhất (${costStructure[0].value}%), cần rà soát lại định mức sử dụng.`
    });
  }

  if (estimatedProfit > 0 && areaPerformance.length > 0) {
    const bestArea = areaPerformance.reduce((prev, current) => {
      const pProfit = parseInt(prev.profit.replace(/\D/g, '')) || 0;
      const cProfit = parseInt(current.profit.replace(/\D/g, '')) || 0;
      return (cProfit > pProfit) ? current : prev;
    }, areaPerformance[0]);

    if (parseInt(bestArea.profit.replace(/\D/g, '')) > 0) {
      insights.push({
        type: 'success',
        priority: 'Tốt',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        text: `Khu "${bestArea.name}" đang có lợi nhuận tốt nhất, có thể dùng làm khu tham chiếu.`
      });
    }
  }

  if (aiDiagnosisCount > 0) {
    insights.push({
      type: 'normal',
      priority: 'Bình thường',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      text: `Có ${aiDiagnosisCount} lần chẩn đoán AI trong kỳ, nên kiểm tra định kỳ tình trạng cây trồng.`
    });
  }

  // 10. Construct Final Payload
  const summaryText = `Trong ${periodLabel.toLowerCase()}, hệ thống ghi nhận tổng chi phí ${totalExpense.toLocaleString('vi-VN')}đ và doanh thu ước tính ${estimatedRevenue.toLocaleString('vi-VN')}đ. Lợi nhuận tạm tính đạt ${estimatedProfit.toLocaleString('vi-VN')}đ.`;

  return {
    ...emptyReport,
    summary: summaryText,
    overview: [
      {
        title: 'Tổng chi phí',
        value: `${totalExpense.toLocaleString('vi-VN')}đ`,
        trend: '',
        trendType: 'up',
        color: 'text-slate-600',
        footer: `Đã ghi nhận ${expenseCount} khoản chi`
      },
      {
        title: 'Tổng thu hoạch',
        value: `${totalHarvestQuantity.toLocaleString('vi-VN')} kg`,
        trend: '',
        trendType: 'up',
        color: 'text-slate-600',
        footer: `Từ ${harvestCount} đợt thu hoạch`
      },
      {
        title: 'Doanh thu ước tính',
        value: `${estimatedRevenue.toLocaleString('vi-VN')}đ`,
        trend: '',
        trendType: 'up',
        color: 'text-slate-600',
        footer: 'Tính theo giá bán dự kiến'
      },
      {
        title: 'Lợi nhuận tạm tính',
        value: `${estimatedProfit.toLocaleString('vi-VN')}đ`,
        trend: '',
        trendType: 'up',
        color: 'text-slate-600',
        footer: 'Chưa bao gồm chi phí phát sinh'
      }
    ],
    monthlyFinance,
    costStructure: finalCostStructure,
    areaPerformance,
    insights: insights.length > 0 ? insights : emptyReport.insights
  };
};
