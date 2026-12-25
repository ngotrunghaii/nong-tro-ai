import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { LIVE_AREA } from '../utils/liveArea.js';
import { buildQuantityInKgExpression, getHarvestUnitLabel } from '../utils/harvestUnits.js';

export const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    // 1. Fetch total areas
    const totalAreas = await CultivationArea.countDocuments({ user: userId, ...LIVE_AREA });

    // 2. Fetch areas to join with other collections
    const userAreas = await CultivationArea.find({ user: userId, ...LIVE_AREA }).select('_id');
    const areaIds = userAreas.map(a => a._id);

    // 3. Fetch total cost
    const expenseAgg = await Expense.aggregate([
      { $match: { cultivationArea: { $in: areaIds }, archivedAt: null } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalCost = expenseAgg.length > 0 ? expenseAgg[0].total : 0;

    // 4. Fetch total harvest (quy đổi kg/tạ/tấn về kg; bao/trái/khác không có hệ số nên không cộng)
    const harvestAgg = await Harvest.aggregate([
      { $match: { cultivationArea: { $in: areaIds }, archivedAt: null } },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: {
              $ifNull: ['$totalRevenue', { $multiply: ['$quantity', '$unitPrice'] }]
            }
          },
          totalQuantityKg: { $sum: buildQuantityInKgExpression() }
        }
      }
    ]);
    const totalHarvest = harvestAgg.length > 0 ? harvestAgg[0].totalRevenue : 0;
    const totalHarvestQuantity = harvestAgg.length > 0 ? harvestAgg[0].totalQuantityKg : 0;

    const harvestQuantities = await Harvest.aggregate([
      { $match: { cultivationArea: { $in: areaIds }, archivedAt: null } },
      { $group: { _id: { $ifNull: ['$unit', 'kg'] }, quantity: { $sum: '$quantity' } } }
    ]);

    // 5. Recent Areas
    const recentAreas = await CultivationArea.find({ user: userId, ...LIVE_AREA })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('name cropType areaSize areaUnit currentStage status location');

    // 6. Recent AI Diagnoses
    const recentDiagnoses = await AiDiagnosis.find({ user: userId, archivedAt: null })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('cultivationArea', 'name cropType');

    // 7. Recent Activities (Merge Logs, Expenses, Harvests)
    const logs = await FarmingLog.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ activityDate: -1, createdAt: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');
    
    const expenses = await Expense.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ expenseDate: -1, createdAt: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');
      
    const harvests = await Harvest.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ harvestDate: -1, createdAt: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');

    let allActivities = [
      ...logs.map(l => ({
        id: l._id,
        type: 'log',
        title: l.activityType,
        date: l.activityDate,
        areaName: l.cultivationArea?.name,
        description: l.content
      })),
      ...expenses.map(e => ({
        id: e._id,
        type: 'expense',
        title: 'Chi phí: ' + e.category,
        date: e.expenseDate,
        areaName: e.cultivationArea?.name,
        amount: e.amount,
        description: `${e.amount.toLocaleString('vi-VN')}đ - ${e.description || e.title || 'Không có ghi chú'}`
      })),
      ...harvests.map(h => ({
        id: h._id,
        type: 'harvest',
        title: 'Thu hoạch',
        date: h.harvestDate,
        areaName: h.cultivationArea?.name,
        amount: h.totalRevenue || 0,
        description: `${h.quantity} ${getHarvestUnitLabel(h.unit)} - Doanh thu: ${(h.totalRevenue || 0).toLocaleString('vi-VN')}đ`
      }))
    ];

    allActivities.sort((a, b) => new Date(b.date) - new Date(a.date));
    allActivities = allActivities.slice(0, 5);

    // 8. Generate Attention Items
    const attentionItems = [];
    if (totalAreas === 0) {
      attentionItems.push('Bạn chưa có khu canh tác nào. Hãy tạo khu canh tác đầu tiên để bắt đầu quản lý.');
    } else {
      if (totalCost === 0) {
        attentionItems.push('Chưa có dữ liệu chi phí nào được ghi nhận. Cần bổ sung để tính lợi nhuận chính xác.');
      }
      if (totalHarvest > 0 && totalCost === 0) {
        attentionItems.push('Đã có doanh thu nhưng chưa có chi phí. Lợi nhuận hiện tại chỉ mang tính tạm tính.');
      }
      
      const [pausedCount, overdueCount, severeDiagnosisAreas] = await Promise.all([
        CultivationArea.countDocuments({ user: userId, status: 'paused', archivedAt: null }),
        CultivationArea.countDocuments({
          user: userId,
          status: 'active',
          expectedHarvestDate: { $ne: null, $lt: new Date() },
          currentStage: { $ne: 'completed' },
          archivedAt: null
        }),
        AiDiagnosis.distinct('cultivationArea', {
          user: userId,
          cultivationArea: { $in: areaIds },
          'result.severity': { $in: ['high', 'critical'] },
          archivedAt: null,
          createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) }
        })
      ]);

      if (pausedCount > 0) {
        attentionItems.push(`Có ${pausedCount} khu canh tác đang ở trạng thái tạm dừng.`);
      }
      if (overdueCount > 0) {
        attentionItems.push(`Có ${overdueCount} khu canh tác đã quá ngày dự kiến thu hoạch.`);
      }
      if (severeDiagnosisAreas.length > 0) {
        attentionItems.push(`Có ${severeDiagnosisAreas.length} khu canh tác ghi nhận sâu bệnh mức độ nghiêm trọng gần đây.`);
      }
    }

    return successResponse(res, 'Lấy dữ liệu tổng quan thành công', {
      stats: {
        totalAreas,
        totalCost,
        totalHarvest,
        totalHarvestQuantity,
        harvestQuantities: harvestQuantities.map(item => ({ unit: item._id, quantity: item.quantity })),
        estimatedProfit: totalHarvest - totalCost
      },
      recentAreas,
      recentDiagnoses,
      recentActivities: allActivities,
      attentionItems
    });
  } catch (error) {
    console.error('Get dashboard overview error:', error);
    return errorResponse(res, 'Lỗi máy chủ khi lấy dữ liệu tổng quan', [], 500);
  }
};
