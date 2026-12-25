import { searchFilter } from '../utils/searchPattern.js';
import { withDraftCreation } from '../utils/draftSubmission.js';
import { validateLedgerBody, validateLedgerQuery, ledgerDateEnd } from '../utils/ledgerValidation.js';
import mongoose from 'mongoose';
import Harvest from '../models/Harvest.js';
import CultivationArea from '../models/CultivationArea.js';
import { validateSeasonRelation } from '../utils/seasonRelation.js';
import { checkArchiveVersion, checkRecordVersion, isRecordConflict, RECORD_CONFLICT_MESSAGE } from '../utils/recordVersion.js';
import { parseMoneyValue } from '../utils/moneyValidation.js';
import { calculateHarvestRevenue, parseHarvestQuantityValue } from '../utils/harvestValidation.js';
import { HARVEST_UNIT_KG_FACTORS, buildQuantityInKgExpression } from '../utils/harvestUnits.js';

/**
 * @desc    Create a new harvest for a specific cultivation area
 * @route   POST /api/cultivation-areas/:cultivationAreaId/harvests
 * @access  Private
 */
export const createHarvest = withDraftCreation(Harvest, 'HARVEST', async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const bodyError = validateLedgerBody(req.body, { dateField: 'harvestDate', textFields: ["title","buyer","note"], partial: false });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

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

    if (!Number.isFinite(parsedQuantity.value * (HARVEST_UNIT_KG_FACTORS[unit || 'kg'] || 1))) return res.status(400).json({ success: false, message: 'Converted quantity is too large.' });
    const parsedPrice = parseMoneyValue(unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' });
    if (parsedPrice.error) {
      return res.status(400).json({ success: false, message: parsedPrice.error });
    }

    const parsedRevenue = calculateHarvestRevenue(parsedQuantity.value, parsedPrice.value);
    if (parsedRevenue.error) {
      return res.status(400).json({ success: false, message: parsedRevenue.error });
    }

    const selectedSeason = await validateSeasonRelation({
      seasonId: seasonId !== undefined ? seasonId : season,
      cultivationAreaId,
      userId,
    });
    if (selectedSeason.error) {
      return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
    }

    // 3. Create harvest
    const harvest = new Harvest({
      ...(req.draftSubmission ? { _id: req.draftSubmission.recordId } : {}),
      user: userId,
      cultivationArea: cultivationAreaId,
      season: selectedSeason.value,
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
});

/**
 * @desc    Get harvests for a specific cultivation area
 * @route   GET /api/cultivation-areas/:cultivationAreaId/harvests
 * @access  Private
 */
export const getHarvests = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const queryError = validateLedgerQuery(req.query);
    if (queryError) return res.status(400).json({ success: false, message: queryError });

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
      if (toDate) query.harvestDate.$lte = ledgerDateEnd(toDate);
    }

    Object.assign(query, searchFilter(q, ['title', 'buyer', 'note']));

    // 3. Execute query with pagination
    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const limitNumber = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNumber - 1) * limitNumber;

    const [items, totalItems] = await Promise.all([
      Harvest.find(query)
        .sort({ harvestDate: -1, createdAt: -1, _id: -1 }) // the ID keeps equal dates in one order across pages
        .skip(skip)
        .limit(limitNumber)
        .populate('season', 'name seasonCode cropType status'),
      Harvest.countDocuments(query),
    ]);

    const aggQuery = { ...query };
    aggQuery.user = new mongoose.Types.ObjectId(userId);
    if (mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      aggQuery.cultivationArea = new mongoose.Types.ObjectId(cultivationAreaId);
    }
    if (aggQuery.season && mongoose.Types.ObjectId.isValid(aggQuery.season)) {
      aggQuery.season = new mongoose.Types.ObjectId(aggQuery.season);
    }

    // 4. Calculate total quantity (kg, chỉ gồm kg/tạ/tấn) and revenue
    const quantities = await Harvest.aggregate([{ $match: aggQuery }, { $group: { _id: { $ifNull: ['$unit', 'kg'] }, quantity: { $sum: '$quantity' } } }]);
    const totalsAgg = await Harvest.aggregate([
      { $match: aggQuery },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: buildQuantityInKgExpression() },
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
          quantities: quantities.map(item => ({ unit: item._id, quantity: item.quantity })),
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
 * @desc    Get one harvest (reload the latest data while editing)
 * @route   GET /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId
 * @access  Private
 */
export const getHarvestById = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const { cultivationAreaId, harvestId } = req.params;
    const userId = req.user._id;

    const cultivationArea = await CultivationArea.findById(cultivationAreaId);
    if (!cultivationArea || cultivationArea.user.toString() !== userId.toString()) {
      return res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại.' });
    }
    if (cultivationArea.status === 'archived' || cultivationArea.archivedAt) {
      return res.status(400).json({ success: false, message: 'Khu canh tác đã lưu trữ.' });
    }

    const harvest = await Harvest.findOne({ _id: harvestId, cultivationArea: cultivationAreaId, user: userId, archivedAt: null });
    if (!harvest) return res.status(404).json({ success: false, message: 'Thu hoạch không tồn tại.' });

    return res.status(200).json({ success: true, message: 'Lấy thu hoạch thành công.', data: harvest.toJSON() });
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
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const bodyError = validateLedgerBody(req.body, { dateField: 'harvestDate', textFields: ["title","buyer","note"], partial: true });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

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

    const versionError = checkRecordVersion(harvest, req.body.version);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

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
    if (req.body.season !== undefined || req.body.seasonId !== undefined) {
      const selectedSeason = await validateSeasonRelation({
        seasonId: req.body.seasonId !== undefined ? req.body.seasonId : req.body.season,
        cultivationAreaId,
        userId,
      });
      if (selectedSeason.error) {
        return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
      }
      harvest.season = selectedSeason.value;
    }

    if (!Number.isFinite(harvest.quantity * (HARVEST_UNIT_KG_FACTORS[harvest.unit || 'kg'] || 1))) return res.status(400).json({ success: false, message: 'Converted quantity is too large.' });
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
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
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
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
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

    const versionError = checkArchiveVersion(harvest, req.body);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

    harvest.archivedAt = new Date();
    await harvest.save();

    res.status(200).json({
      success: true,
      message: 'Xóa thu hoạch thành công.',
      data: {}
    });

  } catch (error) {
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
    next(error);
  }
};

