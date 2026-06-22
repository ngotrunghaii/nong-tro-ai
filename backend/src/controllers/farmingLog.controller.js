import mongoose from 'mongoose';
import FarmingLog, { FARMING_LOG_ACTIVITY_TYPES } from '../models/FarmingLog.js';
import CultivationArea from '../models/CultivationArea.js';

// ─── Shared helper ────────────────────────────────────────────────────────────

/**
 * Verify cultivation area exists, belongs to user, and is not archived.
 * Sends 404 response and returns null on failure; returns area doc on success.
 */
const verifyCultivationArea = async (res, cultivationAreaId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
    res.status(400).json({ success: false, message: 'ID khu canh tác không hợp lệ.' });
    return null;
  }

  const area = await CultivationArea.findById(cultivationAreaId);

  if (!area || area.user.toString() !== userId.toString()) {
    res.status(404).json({ success: false, message: 'Khu canh tác không tồn tại hoặc không thuộc quyền của bạn.' });
    return null;
  }

  if (area.status === 'archived' || area.archivedAt) {
    res.status(400).json({ success: false, message: 'Khu canh tác đã được lưu trữ, không thể ghi nhật ký.' });
    return null;
  }

  return area;
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * @desc    Tạo nhật ký canh tác mới cho một khu canh tác
 * @route   POST /api/cultivation-areas/:cultivationAreaId/farming-logs
 * @access  Private
 */
export const createFarmingLog = async (req, res, next) => {
  try {
    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    // 2. Extract and validate body — never trust client for user, cultivationArea, archivedAt
    const { activityType, activityDate, content, performer, note } = req.body;

    // activityType: required, must be valid enum
    if (!activityType) {
      return res.status(400).json({ success: false, message: 'Loại hoạt động (activityType) là bắt buộc.' });
    }
    if (!FARMING_LOG_ACTIVITY_TYPES.includes(activityType)) {
      return res.status(400).json({
        success: false,
        message: `Loại hoạt động không hợp lệ. Các giá trị hợp lệ: ${FARMING_LOG_ACTIVITY_TYPES.join(', ')}.`,
      });
    }

    // activityDate: required
    if (!activityDate) {
      return res.status(400).json({ success: false, message: 'Ngày thực hiện (activityDate) là bắt buộc.' });
    }
    const parsedDate = new Date(activityDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Ngày thực hiện không đúng định dạng.' });
    }

    // content: required, at least 2 chars
    if (!content || typeof content !== 'string' || content.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Nội dung công việc phải có ít nhất 2 ký tự.' });
    }

    // 3. Create document
    const farmingLog = new FarmingLog({
      user: userId,
      cultivationArea: cultivationAreaId,
      activityType,
      activityDate: parsedDate,
      content: content.trim(),
      performer: performer ? String(performer).trim() : '',
      note: note ? String(note).trim() : '',
      images: [], // upload ảnh thật sẽ được bổ sung ở bước sau
    });

    await farmingLog.save();

    return res.status(201).json({
      success: true,
      message: 'Tạo nhật ký canh tác thành công.',
      data: farmingLog.toJSON(),
    });
  } catch (error) {
    console.error('[FarmingLog] createFarmingLog error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: ' + messages.join(', ') });
    }

    next(error);
  }
};
