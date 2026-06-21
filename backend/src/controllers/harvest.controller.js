import Harvest from '../models/Harvest.js';
import CultivationArea from '../models/CultivationArea.js';

/**
 * @desc    Create a new harvest for a specific cultivation area
 * @route   POST /api/cultivation-areas/:cultivationAreaId/harvests
 * @access  Private
 */
export const createHarvest = async (req, res, next) => {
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
      });
    }

    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({
        success: false,
        message: 'Không thể thêm thu hoạch vào khu canh tác đã lưu trữ.',
      });
    }

    // 2. Extract fields from body
    const {
      title,
      harvestDate,
      quantity,
      unit,
      unitPrice,
      totalRevenue,
      buyer,
      quality,
      paymentStatus,
      note,
    } = req.body;

    if (quantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ: quantity không được âm.',
      });
    }

    if (unitPrice !== undefined && unitPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ: unitPrice không được âm.',
      });
    }

    if (totalRevenue !== undefined && totalRevenue < 0) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ: totalRevenue không được âm.',
      });
    }

    // 3. Create harvest
    const harvest = new Harvest({
      user: userId,
      cultivationArea: cultivationAreaId,
      title,
      harvestDate,
      quantity,
      unit: unit || 'kg',
      unitPrice: unitPrice || 0,
      totalRevenue,
      buyer: buyer || '',
      quality: quality || 'unknown',
      paymentStatus: paymentStatus || 'paid',
      note: note || '',
    });

    if (harvest.totalRevenue === undefined || harvest.totalRevenue === null || harvest.totalRevenue === 0) {
      harvest.totalRevenue = harvest.quantity * harvest.unitPrice;
    }

    await harvest.save();

    res.status(201).json({
      success: true,
      message: 'Tạo thu hoạch thành công.',
      data: harvest.toJSON(),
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
