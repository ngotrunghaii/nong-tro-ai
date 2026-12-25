import { searchFilter } from '../utils/searchPattern.js';
import { withDraftCreation } from '../utils/draftSubmission.js';
import { validateLedgerBody, validateLedgerQuery, ledgerDateEnd } from '../utils/ledgerValidation.js';
import mongoose from 'mongoose';
import FarmingLog, { FARMING_LOG_ACTIVITY_TYPES } from '../models/FarmingLog.js';
import CultivationArea from '../models/CultivationArea.js';
import { validateSeasonRelation } from '../utils/seasonRelation.js';
import { checkArchiveVersion, checkRecordVersion, isRecordConflict, RECORD_CONFLICT_MESSAGE } from '../utils/recordVersion.js';
import { prepareImages } from '../utils/imageValidation.js';
import { uploadImageBuffer, deleteImageByPublicId } from '../services/cloudinaryService.js';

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
export const createFarmingLog = withDraftCreation(FarmingLog, 'FARMING_LOG', async (req, res, next) => {
  const uploadedImages = []; // track for rollback

  try {
    const bodyError = validateLedgerBody(req.body, { dateField: 'activityDate', textFields: ["content","performer","note"], partial: false });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    // 2. Extract and validate body — never trust client for user, cultivationArea, archivedAt
    const { activityType, activityDate, content, performer, note, season, seasonId } = req.body;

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

    const selectedSeason = await validateSeasonRelation({
      seasonId: seasonId !== undefined ? seasonId : season,
      cultivationAreaId,
      userId,
    });
    if (selectedSeason.error) {
      return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
    }

    // 3. Upload images to Cloudinary (if any files attached)
    if (req.files && req.files.length > 0) {
      // Check every image before the first upload, so a bad one leaves nothing behind.
      const prepared = await prepareImages(req.files);
      if (prepared.error) return res.status(prepared.status).json({ success: false, code: prepared.code, message: prepared.error });

      const cloudinaryReady =
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET;

      if (!cloudinaryReady) {
        return res.status(400).json({ success: false, message: 'Thiếu cấu hình Cloudinary. Vui lòng cấu hình trước khi upload ảnh.' });
      }

      const folder = `${process.env.CLOUDINARY_FOLDER || 'nong-tro-ai'}/farming-logs`;

      for (const buffer of prepared.buffers) {
        try {
          const result = await uploadImageBuffer(buffer, { folder });
          uploadedImages.push(result);
        } catch (uploadErr) {
          console.error('[FarmingLog] Lỗi upload ảnh:', uploadErr);
          // Cleanup any already-uploaded images
          for (const img of uploadedImages) {
            if (img.publicId) await deleteImageByPublicId(img.publicId).catch(() => {});
          }
          return res.status(400).json({ success: false, message: 'Lỗi khi upload ảnh lên Cloudinary. Vui lòng thử lại.' });
        }
      }
    }

    // 4. Create document
    const farmingLog = new FarmingLog({
      ...(req.draftSubmission ? { _id: req.draftSubmission.recordId } : {}),
      user: userId,
      cultivationArea: cultivationAreaId,
      season: selectedSeason.value,
      activityType,
      activityDate: parsedDate,
      content: content.trim(),
      performer: performer ? String(performer).trim() : '',
      note: note ? String(note).trim() : '',
      images: uploadedImages,
    });

    await farmingLog.save();

    return res.status(201).json({
      success: true,
      message: 'Tạo nhật ký canh tác thành công.',
      data: farmingLog.toJSON(),
    });
  } catch (error) {
    console.error('[FarmingLog] createFarmingLog error:', error);

    // An insert may have committed even if its acknowledgement failed.
    let safeToCleanup = !req.draftSubmission;
    if (req.draftSubmission) {
      try { safeToCleanup = !await FarmingLog.exists({ _id: req.draftSubmission.recordId, user: req.user._id }); }
      catch { safeToCleanup = false; }
    }
    if (safeToCleanup) for (const img of uploadedImages) {
      if (img.publicId) await deleteImageByPublicId(img.publicId).catch(() => {});
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ: ' + messages.join(', ') });
    }

    next(error);
  }
});

/**
 * @desc    Lấy danh sách nhật ký canh tác của một khu canh tác
 * @route   GET /api/cultivation-areas/:cultivationAreaId/farming-logs
 * @access  Private
 */
export const getFarmingLogs = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const queryError = validateLedgerQuery(req.query, { from: 'dateFrom', to: 'dateTo', search: 'keyword' });
    if (queryError) return res.status(400).json({ success: false, message: queryError });

    const { cultivationAreaId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    // 2. Parse query params
    const {
      page = 1,
      limit = 10,
      activityType,
      dateFrom,
      dateTo,
      keyword,
      seasonId,
      season,
    } = req.query;

    const pageNumber  = Math.max(parseInt(page, 10) || 1, 1);
    const limitNumber = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNumber - 1) * limitNumber;

    // 3. Build filter — only active (non-archived) logs belonging to this user + area
    const filter = {
      user: userId,
      cultivationArea: cultivationAreaId,
      archivedAt: null,
    };

    if (activityType && FARMING_LOG_ACTIVITY_TYPES.includes(activityType)) {
      filter.activityType = activityType;
    }

    const filterSeason = seasonId || season;
    if (filterSeason) filter.season = filterSeason;

    if (dateFrom || dateTo) {
      filter.activityDate = {};
      if (dateFrom) {
        const from = new Date(dateFrom);
        if (!isNaN(from.getTime())) filter.activityDate.$gte = from;
      }
      if (dateTo) {
        const to = new Date(dateTo);
        if (!isNaN(to.getTime())) {
          // Include the entire end day
          to.setUTCHours(23, 59, 59, 999);
          filter.activityDate.$lte = to;
        }
      }
    }

    Object.assign(filter, searchFilter(keyword, ['content', 'performer', 'note']));

    // 4. Query — newest activity first, then newest created
    const [items, totalItems] = await Promise.all([
      FarmingLog.find(filter)
        .sort({ activityDate: -1, createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNumber)
        .populate('season', 'name seasonCode cropType status'),
      FarmingLog.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalItems / limitNumber);

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách nhật ký canh tác thành công.',
      data: {
        items: items.map((item) => item.toJSON()),
        pagination: {
          page:        pageNumber,
          limit:       limitNumber,
          totalItems,
          totalPages,
          hasNextPage: pageNumber < totalPages,
          hasPrevPage: pageNumber > 1,
        },
      },
    });
  } catch (error) {
    console.error('[FarmingLog] getFarmingLogs error:', error);
    next(error);
  }
};

/**
 * @desc    Lấy một nhật ký canh tác (tải dữ liệu mới nhất khi đang sửa)
 * @route   GET /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId
 * @access  Private
 */
export const getFarmingLogById = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const { cultivationAreaId, logId } = req.params;
    const area = await verifyCultivationArea(res, cultivationAreaId, req.user._id);
    if (!area) return;
    const log = await FarmingLog.findOne({ _id: logId, cultivationArea: cultivationAreaId, user: req.user._id, archivedAt: null });
    if (!log) return res.status(404).json({ success: false, message: 'Nhật ký canh tác không tồn tại hoặc đã bị xóa.' });
    return res.status(200).json({ success: true, message: 'Lấy nhật ký canh tác thành công.', data: log.toJSON() });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cập nhật nhật ký canh tác (chưa sửa ảnh)
 * @route   PUT /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId
 * @access  Private
 */
export const updateFarmingLog = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const bodyError = validateLedgerBody(req.body, { dateField: 'activityDate', textFields: ["content","performer","note"], partial: true });
    if (bodyError) return res.status(400).json({ success: false, message: bodyError });

    const { cultivationAreaId, logId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    // 2. Find log
    const log = await FarmingLog.findOne({
      _id: logId,
      cultivationArea: cultivationAreaId,
      user: userId,
      archivedAt: null,
    });

    if (!log) {
      return res.status(404).json({ success: false, message: 'Nhật ký canh tác không tồn tại hoặc đã bị xóa.' });
    }

    const versionError = checkRecordVersion(log, req.body.version);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

    // 3. Extract and validate body
    const { activityType, activityDate, content, performer, note } = req.body;

    if (activityType) {
      if (!FARMING_LOG_ACTIVITY_TYPES.includes(activityType)) {
        return res.status(400).json({
          success: false,
          message: `Loại hoạt động không hợp lệ. Các giá trị hợp lệ: ${FARMING_LOG_ACTIVITY_TYPES.join(', ')}.`,
        });
      }
      log.activityType = activityType;
    }

    if (activityDate) {
      const parsedDate = new Date(activityDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Ngày thực hiện không đúng định dạng.' });
      }
      log.activityDate = parsedDate;
    }

    if (content !== undefined) {
      if (typeof content !== 'string' || content.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Nội dung công việc phải có ít nhất 2 ký tự.' });
      }
      log.content = content.trim();
    }

    if (performer !== undefined) {
      log.performer = String(performer).trim();
    }

    if (note !== undefined) {
      log.note = String(note).trim();
    }

    if (req.body.season !== undefined || req.body.seasonId !== undefined) {
      const selectedSeason = await validateSeasonRelation({
        seasonId: req.body.seasonId !== undefined ? req.body.seasonId : req.body.season,
        cultivationAreaId,
        userId,
      });
      if (selectedSeason.error) {
        return res.status(selectedSeason.statusCode).json({ success: false, message: selectedSeason.error });
      }
      log.season = selectedSeason.value;
    }

    await log.save();

    return res.status(200).json({
      success: true,
      message: 'Cập nhật nhật ký canh tác thành công.',
      data: log.toJSON(),
    });
  } catch (error) {
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
    console.error('[FarmingLog] updateFarmingLog error:', error);
    next(error);
  }
};

/**
 * @desc    Xóa mềm nhật ký canh tác
 * @route   PATCH /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId/archive
 * @access  Private
 */
export const archiveFarmingLog = async (req, res, next) => {
  try {
    if (Object.values(req.params).some(value => !/^[a-f0-9]{24}$/i.test(value))) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    const { cultivationAreaId, logId } = req.params;
    const userId = req.user._id;

    // 1. Verify cultivation area
    const area = await verifyCultivationArea(res, cultivationAreaId, userId);
    if (!area) return;

    // 2. Find log
    const log = await FarmingLog.findOne({
      _id: logId,
      cultivationArea: cultivationAreaId,
      user: userId,
      archivedAt: null,
    });

    if (!log) {
      return res.status(404).json({ success: false, message: 'Nhật ký canh tác không tồn tại hoặc đã bị xóa.' });
    }

    const versionError = checkArchiveVersion(log, req.body);
    if (versionError) return res.status(versionError.statusCode).json({ success: false, message: versionError.message });

    // 3. Soft delete
    log.archivedAt = new Date();
    await log.save();

    return res.status(200).json({
      success: true,
      message: 'Xóa nhật ký canh tác thành công.',
      data: {},
    });
  } catch (error) {
    if (isRecordConflict(error)) return res.status(409).json({ success: false, message: RECORD_CONFLICT_MESSAGE });
    console.error('[FarmingLog] archiveFarmingLog error:', error);
    next(error);
  }
};
