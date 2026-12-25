import AiDiagnosis from '../models/AiDiagnosis.js';
import CultivationArea from '../models/CultivationArea.js';
import { analyzePlantDiseaseWithGemini, checkAiHealth } from '../services/aiDiagnosisService.js';
import { uploadImageBuffer } from '../services/cloudinaryService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import mongoose from 'mongoose';
import cloudinary from '../config/cloudinary.js';
import { prepareImages } from '../utils/imageValidation.js';
import { cropLabel } from '../utils/cropLabels.js';

// Never log provider messages, supplied fields, URLs, credentials or raw AI text.
const logFailure = (operation, error) => console.error('[aiDiagnosis]', {
  operation, name: String(error?.name || 'Error').replace(/[^a-zA-Z]/g, '').slice(0, 40),
  code: typeof error?.code === 'number' ? error.code : undefined,
  status: Number(error?.status || error?.statusCode) || 500,
});
const cleanupAsset = async asset => {
  if (!asset?.publicId || !asset.url) return;
  try {
    // Use the exact provider ID. Never derive it from a basename or guess a folder.
    const url = new URL(asset.url), cloud = process.env.CLOUDINARY_CLOUD_NAME;
    const encodedId = asset.publicId.split('/').map(encodeURIComponent).join('/');
    const suffix = url.pathname.split('/image/upload/')[1]?.replace(/^v[0-9]+\//, '');
    if (url.protocol !== 'https:' || url.host !== 'res.cloudinary.com' || url.username || url.password ||
        !cloud || !url.pathname.startsWith('/' + encodeURIComponent(cloud) + '/image/upload/') ||
        !['png', 'jpg', 'jpeg', 'webp'].some(ext => suffix === encodedId + '.' + ext)) return;
    const referenced = await AiDiagnosis.exists({ $or: [
      { 'image.publicId': asset.publicId }, { 'images.publicId': asset.publicId },
      { 'image.url': asset.url }, { 'images.url': asset.url },
    ] });
    if (!referenced) await cloudinary.uploader.destroy(asset.publicId);
  } catch (error) { logFailure('cleanup: preserved on uncertainty', error); }
};
const publicDiagnosis = diagnosis => {
  const result = diagnosis.toObject(); delete result.rawAiResponse; return result;
};

// ─── Helper: verify cultivation area ownership ─────────────────────────────────

const verifyCultivationArea = async (cultivationAreaId, userId) => {
  const area = await CultivationArea.findById(cultivationAreaId);
  if (!area) {
    const err = new Error('Không tìm thấy khu canh tác.');
    err.statusCode = 404;
    throw err;
  }
  if (area.user.toString() !== userId.toString()) {
    const err = new Error('Bạn không có quyền sử dụng khu canh tác này.');
    err.statusCode = 403;
    throw err;
  }
  return area;
};

// ─── POST /api/ai-diagnosis ────────────────────────────────────────────────────

export const createDiagnosis = async (req, res) => {
  // Per-request ledger also owns uploads that finish after a sibling failed/HTTP response ended.
  const assets = [], cleanups = new Map();
  let abandoned = false;
  const cleanup = asset => {
    if (!cleanups.has(asset.publicId)) cleanups.set(asset.publicId, cleanupAsset(asset));
    return cleanups.get(asset.publicId);
  };
  const abandon = async () => { abandoned = true; await Promise.all(assets.map(cleanup)); };
  try {
    const { cultivationAreaId, cropType, symptomDescription } = req.body;
    const userId = req.user._id;

    // Validate cropType
    if (typeof cropType !== 'string' || !cropType.trim() || cropType.trim().length > 100) {
      return errorResponse(res, 'Loại cây phải là chuỗi không rỗng, tối đa 100 ký tự.', [], 400);
    }

    // The form sends a crop code. The prompt and the history use its Vietnamese label,
    // as they did when the form sent labels, which are still accepted.
    const crop = cropLabel(cropType.trim());
    // Bound free-text labels to 100 characters; symptoms follow the existing 300-character form.
    if (symptomDescription !== undefined && (typeof symptomDescription !== 'string' || symptomDescription.trim().length > 300)) {
      return errorResponse(res, 'symptomDescription: maximum 300 characters.', [], 400, 'INVALID_INPUT');
    }
    if (cultivationAreaId !== undefined && typeof cultivationAreaId !== 'string') {
      return errorResponse(res, 'Invalid cultivation area.', [], 400, 'INVALID_INPUT');
    }

    // Handle both req.files.images and req.files.image
    let files = [];
    if (req.files?.images?.length) files.push(...req.files.images);
    if (req.files?.image?.length) files.push(...req.files.image);

    // Validate image required for AI Vision
    if (files.length === 0) {
      return errorResponse(
        res,
        'Vui lòng upload ít nhất 1 ảnh cây trồng để chẩn đoán AI Vision.',
        [],
        400
      );
    }
    if (files.length > 3) {
      return errorResponse(res, 'Chỉ được upload tối đa 3 ảnh.', [], 400);
    }

    const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    for (const f of files) {
      if (!ALLOWED_MIME_TYPES.includes(f.mimetype)) {
        return errorResponse(res, 'Định dạng ảnh không hợp lệ. Vui lòng dùng JPG, PNG hoặc WEBP.', [], 400);
      }
    }
    const prepared = await prepareImages(files);
    if (prepared.error) return errorResponse(res, prepared.error, [], prepared.status, prepared.code);

    // Verify cultivation area ownership if provided
    if (cultivationAreaId) {
      if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
        return errorResponse(res, 'Khu canh tác không hợp lệ.', [], 400);
      }
      await verifyCultivationArea(cultivationAreaId, userId);
    }

    let uploadedImages;
    try {
      // Upload tất cả ảnh lên Cloudinary
      uploadedImages = await Promise.all(
        files.map(async (f, index) => {
          const uploadResult = await uploadImageBuffer(prepared.buffers[index], {
            folder: `${process.env.CLOUDINARY_FOLDER || 'nongtro-ai'}/ai-diagnosis`,
          });
          const asset = {
            url: uploadResult.secureUrl, publicId: uploadResult.publicId,
            originalName: f.originalname || uploadResult.originalFilename,
            size: uploadResult.bytes, mimeType: f.mimetype,
          };
          assets.push(asset);
          if (abandoned) await cleanup(asset);
          return asset;
        })
      );
    } catch (uploadErr) {
      await abandon();
      logFailure('upload', uploadErr);
      return errorResponse(res, 'Không thể tải ảnh lên hệ thống lưu trữ. Vui lòng thử lại.', [], 500);
    }

    // The AI step can take 30 seconds and reads the stored images, so free the uploaded bytes now.
    prepared.buffers.length = 0;
    files.forEach(f => { f.buffer = null; });
    req.releaseImageUpload?.();

    // Gọi Gemini Vision (tự fallback nếu lỗi)
    const { result, source, aiModel, rawAiResponse } =
      await analyzePlantDiseaseWithGemini({
        imageUrls: uploadedImages.map(img => img.url),
        cropType: crop,
        symptomDescription,
      });

    // Lưu vào MongoDB
    const diagnosis = await AiDiagnosis.create({
      user: userId,
      cultivationArea: cultivationAreaId || undefined,
      cropType: crop,
      symptomDescription,
      image: uploadedImages[0], // backward compatibility
      images: uploadedImages,
      result,
      aiProvider: 'gemini',
      aiModel: aiModel || undefined,
      source,
      rawAiResponse: rawAiResponse || undefined,
    });

    return successResponse(
      res,
      'Chẩn đoán AI Vision thành công.',
      publicDiagnosis(diagnosis),
      201
    );
  } catch (err) {
    await abandon();
    logFailure('create', err);
    const status = err.status || err.statusCode || 500;
    const code = err.code || '';

    // Log code thay vì message — tránh lộ thông tin kỹ thuật
    console.error(`[aiDiagnosis] Controller Error [${status}] code=${code || 'unknown'}`);

    // Bảng phân loại lỗi theo code chuẩn hóa
    const errorMap = {
      AI_INVALID_RESPONSE: { status: 502, message: 'Dữ liệu AI không hợp lệ. Vui lòng thử lại.' },
      INVALID_IMAGE: {
        status: 400,
        message: 'Ảnh không hợp lệ hoặc không đọc được. Vui lòng đảm bảo ảnh rõ nét và đúng định dạng (JPG, PNG, WEBP).',
      },
      NO_API_KEY: {
        status: 503,
        message: 'Dịch vụ AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
      },
      AI_RATE_LIMIT: {
        status: 429,
        message: 'Dịch vụ AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.',
      },
      AI_UNAVAILABLE: {
        status: 503,
        message: 'Dịch vụ AI hiện đang quá tải, vui lòng thử lại sau.',
      },
      AI_TIMEOUT: {
        status: 503,
        message: 'Dịch vụ AI phản hồi quá lâu. Vui lòng thử lại sau.',
      },
    };

    const mapped = errorMap[code];
    if (mapped) {
      return errorResponse(res, mapped.message, [], mapped.status, code);
    }

    // Fallback cho lỗi 400 validation (từ verifyCultivationArea, v.v.)
    if (status === 400) {
      return errorResponse(res, err.message || 'Ảnh hoặc dữ liệu gửi lên không hợp lệ.', [], 400, 'INVALID_INPUT');
    }
    if (status === 403 || status === 404) {
      return errorResponse(res, err.message || 'Không có quyền thực hiện hành động này.', [], status, 'FORBIDDEN');
    }

    return errorResponse(res, 'Chẩn đoán thất bại. Vui lòng thử lại sau.', [], 500, 'INTERNAL_ERROR');
  }
};

// ─── GET /api/ai-diagnosis ─────────────────────────────────────────────────────

export const getDiagnoses = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id, archivedAt: null };

    const [diagnoses, total] = await Promise.all([
      AiDiagnosis.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate('cultivationArea', 'name location')
        .select('-rawAiResponse'), // không trả rawAiResponse trong list để nhẹ response
      AiDiagnosis.countDocuments(filter),
    ]);

    return successResponse(res, 'Lấy lịch sử chẩn đoán thành công.', {
      items: diagnoses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    logFailure('read/archive', err);
    return errorResponse(res, 'Không thể xử lý yêu cầu. Vui lòng thử lại.', [], 500, 'INTERNAL_ERROR');
  }
};

// ─── GET /api/ai-diagnosis/:id ─────────────────────────────────────────────────

export const getDiagnosisById = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return errorResponse(res, 'Invalid diagnosis id.', [], 400, 'INVALID_INPUT');
    const diagnosis = await AiDiagnosis.findById(req.params.id).populate(
      'cultivationArea',
      'name location'
    ).select('-rawAiResponse');

    if (!diagnosis || diagnosis.archivedAt) {
      return errorResponse(res, 'Không tìm thấy kết quả chẩn đoán.', [], 404);
    }

    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Bạn không có quyền xem kết quả này.', [], 403);
    }

    return successResponse(res, 'Lấy chi tiết chẩn đoán thành công.', diagnosis);
  } catch (err) {
    logFailure('read/archive', err);
    return errorResponse(res, 'Không thể xử lý yêu cầu. Vui lòng thử lại.', [], 500, 'INTERNAL_ERROR');
  }
};

// ─── DELETE /api/ai-diagnosis/:id (soft delete) ───────────────────────────────

export const deleteDiagnosis = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return errorResponse(res, 'Invalid diagnosis id.', [], 400, 'INVALID_INPUT');
    const diagnosis = await AiDiagnosis.findById(req.params.id);

    if (!diagnosis || diagnosis.archivedAt) {
      return errorResponse(res, 'Không tìm thấy kết quả chẩn đoán.', [], 404);
    }

    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Bạn không có quyền xóa kết quả này.', [], 403);
    }

    // Update only the archive marker; legacy malformed result fields must remain readable/archivable.
    await AiDiagnosis.updateOne({ _id: diagnosis._id, user: req.user._id, archivedAt: null }, { $set: { archivedAt: new Date() } });

    return successResponse(res, 'Đã lưu trữ kết quả chẩn đoán thành công.');
  } catch (err) {
    logFailure('read/archive', err);
    return errorResponse(res, 'Không thể xử lý yêu cầu. Vui lòng thử lại.', [], 500, 'INTERNAL_ERROR');
  }
};

// ─── GET /api/ai-diagnosis/health ──────────────────────────────────────────────

export const getHealth = async (req, res) => {
  try {
    const healthResult = await checkAiHealth();
    return successResponse(
      res,
      healthResult.message || healthResult.reason || 'Kiểm tra trạng thái AI Vision',
      healthResult
    );
  } catch (err) {
    return errorResponse(res, 'Lỗi khi kiểm tra trạng thái AI Vision.', [], 500);
  }
};
