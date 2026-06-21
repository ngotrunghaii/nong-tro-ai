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

/**
 * @desc    Get harvests for a specific cultivation area
 * @route   GET /api/cultivation-areas/:cultivationAreaId/harvests
 * @access  Private
 */
export const getHarvests = async (req, res, next) => {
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
        message: 'Khu canh tác đã lưu trữ.',
      });
    }

    // 2. Build query
    const {
      page = 1,
      limit = 10,
      quality,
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

    if (quality) query.quality = quality;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (fromDate || toDate) {
      query.harvestDate = {};
      if (fromDate) query.harvestDate.$gte = new Date(fromDate);
      if (toDate) query.harvestDate.$lte = new Date(toDate);
    }

    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { buyer: { $regex: q, $options: 'i' } },
        { note: { $regex: q, $options: 'i' } },
      ];
    }

    // 3. Execute query with pagination
    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = parseInt(limit, 10) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    const [items, totalItems] = await Promise.all([
      Harvest.find(query)
        .sort({ harvestDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Harvest.countDocuments(query),
    ]);

    // 4. Calculate total quantity and revenue
    const totalsAgg = await Harvest.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalRevenue' }
        }
      }
    ]);
    
    const totalQuantity = totalsAgg.length > 0 ? totalsAgg[0].totalQuantity : 0;
    const totalRevenue = totalsAgg.length > 0 ? totalsAgg[0].totalRevenue : 0;

    const totalPages = Math.ceil(totalItems / limitNumber);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách thu hoạch thành công.',
      data: {
        items: items.map(item => item.toJSON()),
        summary: {
          totalQuantity,
          totalRevenue,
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

