import mongoose from 'mongoose';
import Season from '../models/Season.js';
import CultivationArea from '../models/CultivationArea.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const createSeason = async (req, res) => {
  try {
    const { cultivationAreaId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      return errorResponse(res, 'ID khu canh tác không hợp lệ.', [], 400);
    }

    const area = await CultivationArea.findOne({
      _id: cultivationAreaId,
      user: req.user._id,
      status: { $ne: 'archived' }
    });

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác.', [], 404);
    }

    const {
      name,
      cropType,
      seasonCode,
      startDate,
      expectedEndDate,
      actualEndDate,
      status,
      expectedYield,
      yieldUnit,
      estimatedBudget,
      note
    } = req.body;

    if (!name || !startDate || !expectedEndDate) {
      return errorResponse(res, 'Vui lòng điền đầy đủ các trường bắt buộc (name, startDate, expectedEndDate).', [], 400);
    }

    if (new Date(expectedEndDate) < new Date(startDate)) {
      return errorResponse(res, 'Ngày kết thúc dự kiến không được nhỏ hơn ngày bắt đầu.', [], 400);
    }

    if (actualEndDate && new Date(actualEndDate) < new Date(startDate)) {
      return errorResponse(res, 'Ngày kết thúc thực tế không được nhỏ hơn ngày bắt đầu.', [], 400);
    }

    if (expectedYield !== undefined && expectedYield !== null && Number(expectedYield) < 0) {
      return errorResponse(res, 'Sản lượng dự kiến phải lớn hơn hoặc bằng 0.', [], 400);
    }

    if (estimatedBudget !== undefined && estimatedBudget !== null && Number(estimatedBudget) < 0) {
      return errorResponse(res, 'Chi phí dự kiến phải lớn hơn hoặc bằng 0.', [], 400);
    }

    if (status && !['planned', 'active'].includes(status)) {
      return errorResponse(res, 'Chỉ được phép tạo mùa vụ với trạng thái planned hoặc active.', [], 400);
    }

    const seasonData = {
      user: req.user._id,
      cultivationArea: cultivationAreaId,
      name,
      cropType: cropType || area.cropType,
      seasonCode: seasonCode || null,
      startDate,
      expectedEndDate,
      actualEndDate: actualEndDate || null,
      status: status || 'planned',
      expectedYield: expectedYield !== undefined && expectedYield !== null ? Number(expectedYield) : null,
      yieldUnit: yieldUnit || 'kg',
      estimatedBudget: estimatedBudget !== undefined && estimatedBudget !== null ? Number(estimatedBudget) : 0,
      note: note || '',
    };

    const newSeason = new Season(seasonData);
    const savedSeason = await newSeason.save();

    return successResponse(res, 'Tạo mùa vụ thành công.', savedSeason, 201);
  } catch (error) {
    console.error('Create Season Error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }

    return errorResponse(res, 'Lỗi hệ thống khi tạo mùa vụ.', [], 500);
  }
};

export const getSeasons = async (req, res) => {
  try {
    const { cultivationAreaId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
      return errorResponse(res, 'ID khu canh tác không hợp lệ.', [], 400);
    }

    const area = await CultivationArea.findOne({
      _id: cultivationAreaId,
      user: req.user._id,
      status: { $ne: 'archived' }
    });

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác.', [], 404);
    }

    const {
      search,
      status,
      cropType,
      page = 1,
      limit = 10,
      sort = 'newest'
    } = req.query;

    const filter = {
      user: req.user._id,
      cultivationArea: cultivationAreaId,
      archivedAt: null
    };

    if (status) {
      if (!['planned', 'active', 'completed', 'cancelled'].includes(status)) {
        return errorResponse(res, 'Trạng thái không hợp lệ.', [], 400);
      }
      filter.status = status;
    }

    if (cropType) {
      filter.cropType = cropType;
    }

    if (search) {
      const searchStr = search.trim().substring(0, 100);
      const searchRegex = new RegExp(searchStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [
        { name: searchRegex },
        { seasonCode: searchRegex },
      ];
    }

    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = Math.min(parseInt(limit, 10) || 10, 50);
    const skip = (pageNumber - 1) * limitNumber;

    let sortOption = { createdAt: -1 };
    switch (sort) {
      case 'newest':
        sortOption = { createdAt: -1 };
        break;
      case 'updated':
        sortOption = { updatedAt: -1 };
        break;
      case 'start_desc':
        sortOption = { startDate: -1 };
        break;
      case 'start_asc':
        sortOption = { startDate: 1 };
        break;
      case 'name_asc':
        sortOption = { name: 1 };
        break;
      default:
        return errorResponse(res, 'Sort không hợp lệ.', [], 400);
    }

    const totalItems = await Season.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limitNumber);

    const seasons = await Season.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNumber)
      .lean();

    const mappedItems = seasons.map((season) => {
      const { _id, __v, ...rest } = season;
      return { id: _id, ...rest, version: __v };
    });

    return successResponse(res, 'Lấy danh sách mùa vụ thành công.', {
      items: mappedItems,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        totalItems,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPrevPage: pageNumber > 1,
      },
    });
  } catch (error) {
    console.error('Get Seasons Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lấy danh sách mùa vụ.', [], 500);
  }
};

export const getSeasonById = async (req, res) => {
  try {
    const { cultivationAreaId, id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId) || !mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID không hợp lệ.', [], 400);
    }

    const season = await Season.findOne({
      _id: id,
      cultivationArea: cultivationAreaId,
      user: req.user._id,
      archivedAt: null,
    }).populate('cultivationArea', 'name cropType location');

    if (!season) {
      return errorResponse(res, 'Không tìm thấy mùa vụ.', [], 404);
    }

    return successResponse(res, 'Lấy chi tiết mùa vụ thành công.', season);
  } catch (error) {
    console.error('Get Season By Id Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lấy chi tiết mùa vụ.', [], 500);
  }
};

export const updateSeason = async (req, res) => {
  try {
    const { cultivationAreaId, id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId) || !mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID không hợp lệ.', [], 400);
    }

    const season = await Season.findOne({
      _id: id,
      cultivationArea: cultivationAreaId,
      user: req.user._id,
      archivedAt: null,
    });

    if (!season) {
      return errorResponse(res, 'Không tìm thấy mùa vụ.', [], 404);
    }

    const {
      name,
      cropType,
      seasonCode,
      startDate,
      expectedEndDate,
      actualEndDate,
      status,
      expectedYield,
      yieldUnit,
      estimatedBudget,
      note,
    } = req.body;

    if (name !== undefined) season.name = name;
    if (cropType !== undefined) season.cropType = cropType;
    if (seasonCode !== undefined) season.seasonCode = seasonCode;
    if (startDate !== undefined) season.startDate = startDate;
    if (expectedEndDate !== undefined) season.expectedEndDate = expectedEndDate;
    if (actualEndDate !== undefined) season.actualEndDate = actualEndDate;
    if (status !== undefined) season.status = status;
    if (expectedYield !== undefined) season.expectedYield = expectedYield;
    if (yieldUnit !== undefined) season.yieldUnit = yieldUnit;
    if (estimatedBudget !== undefined) season.estimatedBudget = estimatedBudget;
    if (note !== undefined) season.note = note;

    const updatedSeason = await season.save();

    return successResponse(res, 'Cập nhật mùa vụ thành công.', updatedSeason);
  } catch (error) {
    console.error('Update Season Error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }
    return errorResponse(res, 'Lỗi hệ thống khi cập nhật mùa vụ.', [], 500);
  }
};

export const archiveSeason = async (req, res) => {
  try {
    const { cultivationAreaId, id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cultivationAreaId) || !mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID không hợp lệ.', [], 400);
    }

    const season = await Season.findOne({
      _id: id,
      cultivationArea: cultivationAreaId,
      user: req.user._id,
      archivedAt: null,
    });

    if (!season) {
      return errorResponse(res, 'Không tìm thấy mùa vụ.', [], 404);
    }

    season.archivedAt = new Date();
    await season.save();

    return successResponse(res, 'Đã lưu trữ mùa vụ thành công.');
  } catch (error) {
    console.error('Archive Season Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi xóa mùa vụ.', [], 500);
  }
};
