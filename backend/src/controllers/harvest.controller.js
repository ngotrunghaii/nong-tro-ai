import Harvest from '../models/Harvest.js';
import CultivationArea from '../models/CultivationArea.js';
import { parseMoneyValue } from '../utils/moneyValidation.js';
import { calculateHarvestRevenue, parseHarvestQuantityValue } from '../utils/harvestValidation.js';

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

    const {
      title,
      harvestDate,
      quantity,
      unit,
      unitPrice,
      buyer,
      quality,
      paymentStatus,
      note,
      season,
      seasonId,
    } = req.body;

    const parsedQuantity = parseHarvestQuantityValue(quantity);
    if (parsedQuantity.error) {
      return res.status(400).json({ success: false, message: parsedQuantity.error });
    }

    const parsedPrice = parseMoneyValue(unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' });
    if (parsedPrice.error) {
      return res.status(400).json({ success: false, message: parsedPrice.error });
    }

    const parsedRevenue = calculateHarvestRevenue(parsedQuantity.value, parsedPrice.value);
    if (parsedRevenue.error) {
      return res.status(400).json({ success: false, message: parsedRevenue.error });
    }

    // 3. Create harvest
    const harvest = new Harvest({
      user: userId,
      cultivationArea: cultivationAreaId,
      season: season || seasonId || null,
      title,
      harvestDate,
      quantity: parsedQuantity.value,
      unit: unit || 'kg',
      unitPrice: parsedPrice.value,
      buyer: buyer || '',
      quality: quality || 'unknown',
      paymentStatus: paymentStatus || 'paid',
      note: note || '',
    });

    harvest.totalRevenue = parsedRevenue.value;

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
      q,
      seasonId,
      season,
    } = req.query;

    const query = {
      user: userId,
      cultivationArea: cultivationAreaId,
      archivedAt: null,
    };

    if (quality) query.quality = quality;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    const filterSeason = seasonId || season;
    if (filterSeason) query.season = filterSeason;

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
        .limit(limitNumber)
        .populate('season', 'name seasonCode cropType status'),
      Harvest.countDocuments(query),
    ]);

    // 4. Calculate total quantity and revenue (quy đổi chuẩn về kg)
    const totalsAgg = await Harvest.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalQuantity: {
            $sum: {
              $switch: {
                branches: [
                  { case: { $eq: ['$unit', 'ton'] }, then: { $multiply: ['$quantity', 1000] } },
                  { case: { $eq: ['$unit', 'quintal'] }, then: { $multiply: ['$quantity', 100] } },
                ],
                default: '$quantity'
              }
            }
          },
          totalRevenue: {
            $sum: {
              $ifNull: ['$totalRevenue', { $multiply: ['$quantity', '$unitPrice'] }]
            }
          }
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

/**
 * @desc    Update a harvest
 * @route   PUT /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId
 * @access  Private
 */
export const updateHarvest = async (req, res, next) => {
  try {
    const { cultivationAreaId, harvestId } = req.params;
    const userId = req.user._id;

    const cultivationArea = await CultivationArea.findById(cultivationAreaId);
    if (!cultivationArea || cultivationArea.user.toString() !== userId.toString()) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }

    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({ success: false, message: 'Không thể sửa thu hoạch của khu canh tác đã lưu trữ.' });
    }

    const harvest = await Harvest.findById(harvestId);
    if (!harvest || harvest.user.toString() !== userId.toString() || harvest.cultivationArea.toString() !== cultivationAreaId.toString()) {
      return res.status(404).json({ success: false, message: 'Thu hoạch không tồn tại.' });
    }

    if (harvest.archivedAt) {
      return res.status(400).json({ success: false, message: 'Không thể sửa thu hoạch đã bị xóa.' });
    }

    const {
      title,
      harvestDate,
      quantity,
      unit,
      unitPrice,
      buyer,
      quality,
      paymentStatus,
      note,
    } = req.body;

    if (title !== undefined) {
      if (title.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: title ít nhất 2 ký tự.' });
      }
      harvest.title = title.trim();
    }
    
    if (harvestDate !== undefined) {
      if (!harvestDate) {
        return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: harvestDate bắt buộc.' });
      }
      harvest.harvestDate = harvestDate;
    }

    if (quantity !== undefined) {
      const parsedQuantity = parseHarvestQuantityValue(quantity);
      if (parsedQuantity.error) {
        return res.status(400).json({ success: false, message: parsedQuantity.error });
      }
      harvest.quantity = parsedQuantity.value;
    }

    if (unitPrice !== undefined) {
      const parsedPrice = parseMoneyValue(unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' });
      if (parsedPrice.error) {
        return res.status(400).json({ success: false, message: parsedPrice.error });
      }
      harvest.unitPrice = parsedPrice.value;
    }

    if (unit !== undefined) harvest.unit = unit;
    if (buyer !== undefined) harvest.buyer = buyer;
    if (quality !== undefined) harvest.quality = quality;
    if (paymentStatus !== undefined) harvest.paymentStatus = paymentStatus;
    if (note !== undefined) harvest.note = note;
    if (req.body.season !== undefined) harvest.season = req.body.season || null;
    if (req.body.seasonId !== undefined) harvest.season = req.body.seasonId || null;

    const parsedRevenue = calculateHarvestRevenue(harvest.quantity, harvest.unitPrice);
    if (parsedRevenue.error) {
      return res.status(400).json({ success: false, message: parsedRevenue.error });
    }
    harvest.totalRevenue = parsedRevenue.value;

    await harvest.save();

    res.status(200).json({
      success: true,
      message: 'Cập nhật thu hoạch thành công.',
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
 * @desc    Soft delete a harvest
 * @route   PATCH /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId/archive
 * @access  Private
 */
export const archiveHarvest = async (req, res, next) => {
  try {
    const { cultivationAreaId, harvestId } = req.params;
    const userId = req.user._id;

    const cultivationArea = await CultivationArea.findById(cultivationAreaId);
    if (!cultivationArea || cultivationArea.user.toString() !== userId.toString()) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }

    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({ success: false, message: 'Không thể thao tác trên khu canh tác đã lưu trữ.' });
    }

    const harvest = await Harvest.findById(harvestId);
    if (!harvest || harvest.user.toString() !== userId.toString() || harvest.cultivationArea.toString() !== cultivationAreaId.toString() || harvest.archivedAt) {
      return res.status(404).json({ success: false, message: 'Thu hoạch không tồn tại.' });
    }

    harvest.archivedAt = new Date();
    await harvest.save();

    res.status(200).json({
      success: true,
      message: 'Xóa thu hoạch thành công.',
      data: {}
    });

  } catch (error) {
    next(error);
  }
};

