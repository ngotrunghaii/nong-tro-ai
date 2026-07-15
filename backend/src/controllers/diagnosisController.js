import AiDiagnosis from '../models/AiDiagnosis.js';
import CultivationArea from '../models/CultivationArea.js';
import { analyzePlantDiseaseWithGemini, checkAiHealth } from '../services/aiDiagnosisService.js';
import { uploadImageBuffer } from '../services/cloudinaryService.js';
import mongoose from 'mongoose';

const formatDiagnosisResponse = (diagnosis) => {
  return {
    _id: diagnosis._id,
    cropType: diagnosis.cropType,
    cultivationAreaId: diagnosis.cultivationArea,
    image: {
      secureUrl: diagnosis.images && diagnosis.images.length > 0 ? diagnosis.images[0].url : (diagnosis.image?.url || '')
    },
    predictedCondition: diagnosis.result?.mainDiagnosis || '',
    confidence: diagnosis.result?.confidence || null,
    severity: diagnosis.result?.severity || 'low',
    symptoms: diagnosis.result?.observations || [],
    recommendations: diagnosis.result?.recommendations || [],
    warning: diagnosis.result?.whenToAskExpert || diagnosis.result?.disclaimer || '',
    createdAt: diagnosis.createdAt,
    // Keep extra fields for rich UI
    result: diagnosis.result,
    source: diagnosis.source,
    images: diagnosis.images
  };
};

export const createDiagnosis = async (req, res) => {
  try {
    const { cultivationAreaId, cropType, note } = req.body;
    const userId = req.user._id;

    if (!cropType || !cropType.trim()) {
      return res.status(400).json({ success: false, message: 'cropType là bắt buộc.' });
    }

    let files = [];
    if (req.files?.images?.length) files.push(...req.files.images);
    if (req.files?.image?.length) files.push(...req.files.image);

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng upload ít nhất 1 ảnh cây trồng để chẩn đoán.' });
    }

    const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    for (const f of files) {
      if (!ALLOWED_MIME_TYPES.includes(f.mimetype)) {
        return res.status(400).json({ success: false, message: 'Định dạng ảnh không hợp lệ. Vui lòng dùng JPG, PNG hoặc WEBP.' });
      }
    }

    if (cultivationAreaId) {
      if (!mongoose.Types.ObjectId.isValid(cultivationAreaId)) {
        return res.status(400).json({ success: false, message: 'Khu canh tác không hợp lệ.' });
      }
      const area = await CultivationArea.findById(cultivationAreaId);
      if (!area || area.user.toString() !== userId.toString()) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền sử dụng khu canh tác này.' });
      }
    }

    let uploadedImages;
    try {
      uploadedImages = await Promise.all(
        files.map(async (f) => {
          const uploadResult = await uploadImageBuffer(f.buffer, {
            folder: `${process.env.CLOUDINARY_FOLDER || 'nongtro-ai'}/diagnoses`,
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
      console.error('[Diagnosis] Cloudinary upload error:', uploadErr.message);
      return res.status(500).json({ success: false, message: 'Không thể tải ảnh lên hệ thống lưu trữ.' });
    }

    const { result, source, aiModel, rawAiResponse } =
      await analyzePlantDiseaseWithGemini({
        imageUrls: uploadedImages.map(img => img.url),
        cropType: cropType.trim(),
        symptomDescription: note,
      });

    const diagnosis = await AiDiagnosis.create({
      user: userId,
      cultivationArea: cultivationAreaId || undefined,
      cropType: cropType.trim(),
      symptomDescription: note,
      image: uploadedImages[0], 
      images: uploadedImages,
      result,
      aiProvider: 'gemini',
      aiModel: aiModel || undefined,
      source,
      rawAiResponse: rawAiResponse || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Chẩn đoán AI thành công.',
      data: formatDiagnosisResponse(diagnosis)
    });

  } catch (err) {
    const status = err.status || err.statusCode || 500;
    const safeMsg = err.message ? err.message.replace(/AIza[a-zA-Z0-9-_]+/g, '[REDACTED]') : 'Lỗi server.';
    console.error(`[Diagnosis] Controller Error [${status}]:`, safeMsg);
    
    let userMessage = 'Chẩn đoán thất bại. Vui lòng thử lại sau.';
    if (status === 400) userMessage = 'Ảnh hoặc dữ liệu gửi lên không hợp lệ.';
    else if (status === 401 || status === 403) userMessage = 'Cấu hình dịch vụ chưa hợp lệ. Vui lòng liên hệ quản trị viên.';
    else if (status === 429) userMessage = 'Dịch vụ AI đang quá tải hoặc đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.';
    else if (status === 503 || status === 504 || safeMsg.includes('timeout') || safeMsg.includes('TIMEOUT')) userMessage = 'Dịch vụ AI tạm thời không phản hồi. Vui lòng thử lại sau.';

    res.status(status).json({ success: false, message: userMessage });
  }
};

export const getDiagnoses = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id, archivedAt: null };
    
    if (req.query.cultivationAreaId) filter.cultivationArea = req.query.cultivationAreaId;
    if (req.query.cropType) filter.cropType = req.query.cropType;

    const [diagnoses, total] = await Promise.all([
      AiDiagnosis.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('cultivationArea', 'name location'),
      AiDiagnosis.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items: diagnoses.map(formatDiagnosisResponse),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        }
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

export const getDiagnosisById = async (req, res) => {
  try {
    const diagnosis = await AiDiagnosis.findById(req.params.id).populate('cultivationArea', 'name location');
    if (!diagnosis || diagnosis.archivedAt) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy kết quả chẩn đoán.' });
    }
    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem kết quả này.' });
    }
    res.json({ success: true, data: formatDiagnosisResponse(diagnosis) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

export const archiveDiagnosis = async (req, res) => {
  try {
    const diagnosis = await AiDiagnosis.findById(req.params.id);
    if (!diagnosis || diagnosis.archivedAt) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy kết quả chẩn đoán.' });
    }
    if (diagnosis.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa kết quả này.' });
    }

    diagnosis.archivedAt = new Date();
    await diagnosis.save();

    res.json({ success: true, message: 'Đã lưu trữ kết quả chẩn đoán thành công.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};


export const getHealth = async (req, res) => {
  try {
    const healthResult = await checkAiHealth();
    res.json({ success: true, message: healthResult.message || healthResult.reason || 'Kiểm tra trạng thái AI', data: healthResult });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi khi kiểm tra trạng thái AI Vision.' });
  }
};
