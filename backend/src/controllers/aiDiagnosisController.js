import AiDiagnosis from '../models/AiDiagnosis.js';
import CultivationArea from '../models/CultivationArea.js';
import { analyzePlantDiseaseWithGemini, ruleBasedFallback, checkAiHealth } from '../services/aiDiagnosisService.js';
import { uploadImageBuffer } from '../services/cloudinaryService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import mongoose from 'mongoose';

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
  try {
    const { cultivationAreaId, cropType, symptomDescription } = req.body;
    const userId = req.user._id;

    // Validate cropType
    if (!cropType || !cropType.trim()) {
      return errorResponse(res, 'cropType là bắt buộc.', [], 400);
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
        files.map(async (f) => {
          const uploadResult = await uploadImageBuffer(f.buffer, {
            folder: `${process.env.CLOUDINARY_FOLDER || 'nongtro-ai'}/ai-diagnosis`,
          });
          return {
            url: uploadResult.secureUrl,
            publicId: uploadResult.publicId,
            originalName: f.originalname || uploadResult.originalFilename,
            size: uploadResult.bytes,
            mimeType: f.mimetype || uploadResult.format,
          };
        })
      );
    } catch (uploadErr) {
      console.error('[aiDiagnosis] Cloudinary upload error:', uploadErr.message);
      return errorResponse(res, 'Không thể tải ảnh lên hệ thống lưu trữ. Vui lòng thử lại.', [], 500);
    }

    // Gọi Gemini Vision (tự fallback nếu lỗi)
    const { result, source, aiModel, rawAiResponse } =
      await analyzePlantDiseaseWithGemini({
        imageUrls: uploadedImages.map(img => img.url),
        cropType: cropType.trim(),
        symptomDescription,
      });

    // Lưu vào MongoDB
    const diagnosis = await AiDiagnosis.create({
      user: userId,
      cultivationArea: cultivationAreaId || undefined,
      cropType: cropType.trim(),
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
      source === 'ai-vision'
        ? 'Chẩn đoán AI Vision thành công.'
        : source === 'ai-unavailable'
        ? 'AI Vision tạm thời không khả dụng, vui lòng thử lại sau.'
        : 'Chẩn đoán hoàn tất (chế độ dự phòng).',
      diagnosis,
      201
    );
  } catch (err) {
    const status = err.statusCode || 500;
    return errorResponse(res, err.message || 'Lỗi server.', [], status);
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
        .sort({ createdAt: -1 })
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
    return errorResponse(res, err.message || 'Lỗi server.', [], 500);
  }
};

// ─── GET /api/ai-diagnosis/:id ─────────────────────────────────────────────────

export const getDiagnosisById = async (req, res) => {
  try {
    const diagnosis = await AiDiagnosis.findById(req.params.id).populate(
      'cultivationArea',
      'name location'
    );

    if (!diagnosis || diagnosis.archivedAt) {
      return errorResponse(res, 'Không tìm thấy kết quả chẩn đoán.', [], 404);
    }

    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Bạn không có quyền xem kết quả này.', [], 403);
    }

    return successResponse(res, 'Lấy chi tiết chẩn đoán thành công.', diagnosis);
  } catch (err) {
    return errorResponse(res, err.message || 'Lỗi server.', [], 500);
  }
};

// ─── DELETE /api/ai-diagnosis/:id (soft delete) ───────────────────────────────

export const deleteDiagnosis = async (req, res) => {
  try {
    const diagnosis = await AiDiagnosis.findById(req.params.id);

    if (!diagnosis || diagnosis.archivedAt) {
      return errorResponse(res, 'Không tìm thấy kết quả chẩn đoán.', [], 404);
    }

    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Bạn không có quyền xóa kết quả này.', [], 403);
    }

    diagnosis.archivedAt = new Date();
    await diagnosis.save();

    return successResponse(res, 'Đã lưu trữ kết quả chẩn đoán thành công.');
  } catch (err) {
    return errorResponse(res, err.message || 'Lỗi server.', [], 500);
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
