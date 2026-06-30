import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch total areas
    const totalAreas = await CultivationArea.countDocuments({ user: userId, archivedAt: null });

    // 2. Fetch areas to join with other collections
    const userAreas = await CultivationArea.find({ user: userId, archivedAt: null }).select('_id');
    const areaIds = userAreas.map(a => a._id);

    // 3. Fetch total cost
    const expenseAgg = await Expense.aggregate([
      { $match: { cultivationArea: { $in: areaIds }, archivedAt: null } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalCost = expenseAgg.length > 0 ? expenseAgg[0].total : 0;

    // 4. Fetch total harvest
    const harvestAgg = await Harvest.aggregate([
      { $match: { cultivationArea: { $in: areaIds }, archivedAt: null } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalRevenue' }, totalQuantity: { $sum: '$quantity' } } }
    ]);
    const totalHarvest = harvestAgg.length > 0 ? harvestAgg[0].totalRevenue : 0;
    const totalHarvestQuantity = harvestAgg.length > 0 ? harvestAgg[0].totalQuantity : 0;

    // 5. Recent Areas
    const recentAreas = await CultivationArea.find({ user: userId, archivedAt: null })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('name cropType area size status location');

    // 6. Recent AI Diagnoses
    const recentDiagnoses = await AiDiagnosis.find({ user: userId, archivedAt: null })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('cultivationArea', 'name cropType');

    // 7. Recent Activities (Merge Logs, Expenses, Harvests)
    const logs = await FarmingLog.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ activityDate: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');
    
    const expenses = await Expense.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ expenseDate: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');
      
    const harvests = await Harvest.find({ cultivationArea: { $in: areaIds }, archivedAt: null })
      .sort({ harvestDate: -1 })
      .limit(5)
      .populate('cultivationArea', 'name');

    let allActivities = [
      ...logs.map(l => ({
        id: l._id,
        type: 'log',
        title: l.activityType, // could be mapped to Vietnamese in frontend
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
        description: `${e.amount.toLocaleString('vi-VN')}đ - ${e.description || 'Không có ghi chú'}`
      })),
      ...harvests.map(h => ({
        id: h._id,
        type: 'harvest',
        title: 'Thu hoạch',
        date: h.harvestDate,
        areaName: h.cultivationArea?.name,
        description: `${h.quantity} kg - Doanh thu: ${h.totalRevenue.toLocaleString('vi-VN')}đ`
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
      
      const diagnosisCount = await AiDiagnosis.countDocuments({ user: userId, archivedAt: null });
      if (diagnosisCount > 0) {
        attentionItems.push('Có lịch sử chẩn đoán AI cây trồng, hãy theo dõi định kỳ để đảm bảo sức khỏe cây trồng.');
      }
      
      const warningAreasCount = await CultivationArea.countDocuments({ user: userId, status: 'warning', archivedAt: null });
      if (warningAreasCount > 0) {
        attentionItems.push(`Có ${warningAreasCount} khu canh tác đang ở trạng thái cần theo dõi/cảnh báo.`);
      }
    }

    return successResponse(res, 'Lấy dữ liệu tổng quan thành công', {
      stats: {
        totalAreas,
        totalCost,
        totalHarvest,
        totalHarvestQuantity,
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
