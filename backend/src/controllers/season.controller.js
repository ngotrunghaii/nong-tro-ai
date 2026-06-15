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
