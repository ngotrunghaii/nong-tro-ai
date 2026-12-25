import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import { withDraftCreation } from '../utils/draftSubmission.js';
import { uploadImageBuffer, deleteImageByPublicId } from '../services/cloudinaryService.js';
import { searchFilter } from '../utils/searchPattern.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { prepareImages } from '../utils/imageValidation.js';
import { AREA_SIZE_TOO_LARGE, isAreaSizeTooLarge } from '../utils/areaSize.js';
import { ARCHIVED_AREA, LIVE_AREA } from '../utils/liveArea.js';
import { checkArchiveVersion, checkRecordVersion, isRecordConflict, RECORD_CONFLICT_MESSAGE } from '../utils/recordVersion.js';

const isValidCoordinateValue = (val) => {
  if (typeof val === 'boolean') return false;
  if (typeof val === 'object' && val !== null) return false;
  if (typeof val === 'number') {
    return Number.isFinite(val) && !Number.isNaN(val);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return false;
    const num = Number(trimmed);
    return Number.isFinite(num) && !Number.isNaN(num);
  }
  return false;
};

const IMAGE_NOT_ATTACHED = 'Ảnh chưa được gửi kèm nên khu canh tác chưa được lưu. Vui lòng tải lại trang rồi chọn lại ảnh.';

// Remove an uploaded image whose record was not saved. A save can commit even when its
// acknowledgement is lost, so an image that a record already uses is kept.
const discardUnsavedImage = async (image, userId) => {
  if (!image?.publicId) return;
  try {
    if (await CultivationArea.exists({ user: userId, 'image.publicId': image.publicId })) return;
    await deleteImageByPublicId(image.publicId);
  } catch (e) {
    console.error('Failed to rollback image:', e);
  }
};

export const createCultivationArea = withDraftCreation(CultivationArea, 'AREA', async (req, res) => {
  let uploadedImage = null;

  try {
    const {
      name,
      cropType,
      areaSize,
      areaUnit,
      plantCount,
      location,
      coordinates, // Can be sent as JSON string if from FormData
      currentStage,
      startDate,
      expectedHarvestDate,
      waterSource,
      farmingMethod,
      note,
      latitude,
      longitude,
    } = req.body;

    if (!req.file && req.body.image !== undefined) return errorResponse(res, IMAGE_NOT_ATTACHED, [], 400);

    // Basic required field checks handled mostly by Mongoose, but we can do quick validation
    if (!name || !cropType || !areaSize || !location || !currentStage) {
      return errorResponse(res, 'Vui lòng điền đầy đủ thông tin bắt buộc.', [], 400);
    }

    if (Number(areaSize) <= 0 || isNaN(Number(areaSize))) {
      return errorResponse(res, 'Diện tích phải lớn hơn 0.', [], 400);
    }
    if (isAreaSizeTooLarge(areaSize, areaUnit)) return errorResponse(res, AREA_SIZE_TOO_LARGE, [], 400);

    if (startDate) {
      const startYear = new Date(startDate).getFullYear();
      if (isNaN(startYear) || startYear < 1970 || startYear > 2100) {
        return errorResponse(res, 'Năm bắt đầu không hợp lệ (hợp lệ từ 1970 đến 2100).', [], 400);
      }
    }

    if (expectedHarvestDate) {
      const harvestYear = new Date(expectedHarvestDate).getFullYear();
      if (isNaN(harvestYear) || harvestYear < 1970 || harvestYear > 2100) {
        return errorResponse(res, 'Năm dự kiến thu hoạch không hợp lệ (hợp lệ từ 1970 đến 2100).', [], 400);
      }
    }

    if (startDate && expectedHarvestDate) {
      if (new Date(expectedHarvestDate) < new Date(startDate)) {
        return errorResponse(res, 'Ngày dự kiến thu hoạch phải lớn hơn hoặc bằng ngày bắt đầu.', [], 400);
      }
    }

    // Parse coordinates if they are sent as string
    let parsedCoordinates = coordinates;
    if (typeof coordinates === 'string') {
      try {
        parsedCoordinates = JSON.parse(coordinates);
      } catch (e) {
        return errorResponse(res, 'Tọa độ không đúng định dạng.', [], 400);
      }
    }

    if (parsedCoordinates !== undefined && parsedCoordinates !== null) {
      if (typeof parsedCoordinates !== 'object' || Array.isArray(parsedCoordinates)) {
        return errorResponse(res, 'Tọa độ không đúng định dạng.', [], 400);
      }
      const cHasLat = parsedCoordinates.lat !== undefined && parsedCoordinates.lat !== '' && parsedCoordinates.lat !== null;
      const cHasLng = parsedCoordinates.lng !== undefined && parsedCoordinates.lng !== '' && parsedCoordinates.lng !== null;
      if (cHasLat && !isValidCoordinateValue(parsedCoordinates.lat)) {
        return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
      }
      if (cHasLng && !isValidCoordinateValue(parsedCoordinates.lng)) {
        return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
      }
      if ((cHasLat && !cHasLng) || (!cHasLat && cHasLng)) {
        return errorResponse(res, 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau.', [], 400);
      }
    }

    if (latitude !== undefined && latitude !== '' && latitude !== null) {
      if (!isValidCoordinateValue(latitude)) {
        return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
      }
    }
    if (longitude !== undefined && longitude !== '' && longitude !== null) {
      if (!isValidCoordinateValue(longitude)) {
        return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
      }
    }

    let rawLat = latitude;
    let rawLng = longitude;

    if (parsedCoordinates !== undefined && parsedCoordinates !== null) {
      if (rawLat === undefined && parsedCoordinates.lat !== undefined) {
        rawLat = parsedCoordinates.lat;
      }
      if (rawLng === undefined && parsedCoordinates.lng !== undefined) {
        rawLng = parsedCoordinates.lng;
      }
    }

    const hasLat = rawLat !== undefined && rawLat !== '' && rawLat !== null;
    const hasLng = rawLng !== undefined && rawLng !== '' && rawLng !== null;

    if ((hasLat && !hasLng) || (!hasLat && hasLng)) {
      return errorResponse(res, 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau.', [], 400);
    }

    let finalLat = null;
    let finalLng = null;
    let finalCoordinates = { lat: null, lng: null };

    if (hasLat && hasLng) {
      const numLat = Number(rawLat);
      const numLng = Number(rawLng);
      if (isNaN(numLat) || isNaN(numLng)) {
        return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
      }
      if (numLat < -90 || numLat > 90) {
        return errorResponse(res, 'Vĩ độ phải nằm trong khoảng từ -90 đến 90.', [], 400);
      }
      if (numLng < -180 || numLng > 180) {
        return errorResponse(res, 'Kinh độ phải nằm trong khoảng từ -180 đến 180.', [], 400);
      }
      finalLat = numLat;
      finalLng = numLng;
      finalCoordinates = { lat: numLat, lng: numLng };
    }

    // Upload image if exists and Cloudinary is configured (AFTER coordinate validation)
    if (req.file) {
      const prepared = await prepareImages([req.file]);
      if (prepared.error) return errorResponse(res, prepared.error, [], prepared.status, prepared.code);

      const cloudinaryReady =
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET &&
        process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban';

      if (cloudinaryReady) {
        try {
          uploadedImage = await uploadImageBuffer(prepared.buffers[0]);
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
          return errorResponse(res, 'Lỗi upload ảnh. Vui lòng thử lại.', [], 400);
        }
      } else {
        return errorResponse(res, 'Hệ thống chưa thể lưu ảnh nên khu canh tác chưa được tạo. Vui lòng bỏ ảnh hoặc thử lại sau.', [], 400);
      }
    }

    const cultivationAreaData = {
      ...(req.draftSubmission ? { _id: req.draftSubmission.recordId } : {}),
      user: req.user._id,
      name,
      cropType,
      areaSize: Number(areaSize),
      areaUnit: areaUnit || 'ha',
      plantCount: plantCount ? Number(plantCount) : null,
      location,
      coordinates: finalCoordinates,
      currentStage,
      startDate: startDate || null,
      expectedHarvestDate: expectedHarvestDate || null,
      waterSource: waterSource || null,
      farmingMethod: farmingMethod || null,
      note: note || '',
      latitude: finalLat,
      longitude: finalLng,
      status: 'active', // ignore req.body.status
    };

    if (uploadedImage) {
      cultivationAreaData.image = uploadedImage;
    }

    const cultivationArea = new CultivationArea(cultivationAreaData);

    const savedArea = await cultivationArea.save();

    return successResponse(res, 'Tạo khu canh tác thành công.', savedArea, 201);
  } catch (error) {
    console.error('Create CultivationArea Error:', error);

    // Rollback image if savedArea failed
    await discardUnsavedImage(uploadedImage, req.user._id);

    // Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }

    return errorResponse(res, 'Lỗi hệ thống khi tạo khu canh tác.', [], 500);
  }
});

export const getCultivationAreas = async (req, res) => {
  try {
    const {
      search,
      cropType,
      currentStage,
      status,
      page = 1,
      limit = 10,
      sort = 'newest',
    } = req.query;
    if ([search, cropType, currentStage, status, sort].some((value) => value !== undefined && typeof value !== 'string')) {
      return errorResponse(res, 'Bộ lọc khu canh tác không hợp lệ.', [], 400);
    }

    const filter = { user: req.user._id };

    // Filter by status
    if (status) {
      if (status === 'archived') {
        filter.$and = [ARCHIVED_AREA];
      } else if (['active', 'paused'].includes(status)) {
        Object.assign(filter, LIVE_AREA, { status });
      }
    } else {
      Object.assign(filter, LIVE_AREA);
    }

    if (cropType) filter.cropType = cropType;
    if (currentStage) filter.currentStage = currentStage;

    // Search by name or location
    Object.assign(filter, searchFilter(search, ['name', 'location']));

    // Pagination
    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const limitNumber = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
    const skip = (pageNumber - 1) * limitNumber;

    // Sorting
    let sortOption = { createdAt: -1 }; // default newest
    switch (sort) {
      case 'newest':
        sortOption = { createdAt: -1 };
        break;
      case 'updated':
        sortOption = { updatedAt: -1 };
        break;
      case 'area_desc':
        sortOption = { areaSizeM2: -1 };
        break;
      case 'area_asc':
        sortOption = { areaSizeM2: 1 };
        break;
      case 'name_asc':
        sortOption = { name: 1 };
        break;
    }

    const totalItems = await CultivationArea.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limitNumber);

    const areas = await CultivationArea.find(filter)
      .sort({ ...sortOption, _id: 1 }) // the ID keeps equal values in one order across pages
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Map `_id` to `id` and remove internal Mongoose fields since we used lean()
    const mappedItems = areas.map((area) => {
      const { _id, __v, ...rest } = area;
      return { id: _id, ...rest, version: __v ?? 0 };
    });

    return successResponse(res, 'Lấy danh sách khu canh tác thành công.', {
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
    console.error('Get CultivationAreas Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lấy danh sách khu canh tác.', [], 500);
  }
};

export const getCultivationStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const matchUser = mongoose.Types.ObjectId.isValid(userId)
      ? { $in: [new mongoose.Types.ObjectId(userId), String(userId)] }
      : String(userId);

    const stats = await CultivationArea.aggregate([
      {
        $match: {
          user: matchUser,
          ...LIVE_AREA,
        },
      },
      {
        $group: {
          _id: null,
          totalAreas: { $sum: 1 },
          totalAreaM2: { $sum: '$areaSizeM2' },
          uniqueCrops: { $addToSet: '$cropType' },
        },
      },
    ]);

    if (!stats || stats.length === 0) {
      return successResponse(res, 'Lấy thống kê khu canh tác thành công.', {
        totalAreas: 0,
        totalAreaM2: 0,
        totalAreaHa: 0,
        uniqueCropTypes: 0,
      }, 200);
    }

    const data = stats[0];
    const totalAreaM2 = data.totalAreaM2 || 0;
    const totalAreaHa = Math.round((totalAreaM2 / 10000) * 100) / 100;
    const uniqueCropTypes = data.uniqueCrops ? data.uniqueCrops.length : 0;

    return successResponse(res, 'Lấy thống kê khu canh tác thành công.', {
      totalAreas: data.totalAreas || 0,
      totalAreaM2,
      totalAreaHa,
      uniqueCropTypes,
    }, 200);
  } catch (error) {
    console.error('Get CultivationStats Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lấy thống kê khu canh tác.', [], 500);
  }
};

export const getCultivationAreaById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID khu canh tác không hợp lệ.', [], 400);
    }

    const area = await CultivationArea.findOne({
      _id: id,
      user: req.user._id,
    }).lean();

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác.', [], 404);
    }

    const { _id, __v, ...rest } = area;
    const mappedArea = { id: _id, ...rest, version: __v ?? 0 };

    return successResponse(res, 'Lấy chi tiết khu canh tác thành công.', mappedArea, 200);
  } catch (error) {
    console.error('Get CultivationAreaById Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lấy chi tiết khu canh tác.', [], 500);
  }
};

export const updateCultivationArea = async (req, res) => {
  let uploadedImage = null;

  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID khu canh tác không hợp lệ.', [], 400);
    }

    const area = await CultivationArea.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác.', [], 404);
    }

    // Before any image upload: a refused edit must not leave files behind.
    const versionError = checkRecordVersion(area, req.body?.version);
    if (versionError) return errorResponse(res, versionError.message, [], versionError.statusCode);
    if (!req.file && req.body.image !== undefined) return errorResponse(res, IMAGE_NOT_ATTACHED, [], 400);

    const {
      name,
      cropType,
      areaSize,
      areaUnit,
      plantCount,
      location,
      coordinates, // Can be sent as JSON string if from FormData
      currentStage,
      startDate,
      expectedHarvestDate,
      waterSource,
      farmingMethod,
      note,
      latitude,
      longitude,
    } = req.body;

    if (areaSize !== undefined && (Number(areaSize) <= 0 || isNaN(Number(areaSize)))) {
      return errorResponse(res, 'Diện tích phải lớn hơn 0.', [], 400);
    }

    // Parse coordinates if they are sent as string
    let parsedCoordinates = coordinates;
    if (typeof coordinates === 'string') {
      try {
        parsedCoordinates = JSON.parse(coordinates);
      } catch (e) {
        return errorResponse(res, 'Tọa độ không đúng định dạng.', [], 400);
      }
    }

    let targetLat = undefined;
    let targetLng = undefined;
    let coordsTouched = false;

    if (parsedCoordinates !== undefined) {
      coordsTouched = true;
      if (parsedCoordinates === null) {
        targetLat = null;
        targetLng = null;
      } else if (typeof parsedCoordinates === 'object' && !Array.isArray(parsedCoordinates)) {
        const cHasLat = parsedCoordinates.lat !== undefined && parsedCoordinates.lat !== '' && parsedCoordinates.lat !== null;
        const cHasLng = parsedCoordinates.lng !== undefined && parsedCoordinates.lng !== '' && parsedCoordinates.lng !== null;
        if (cHasLat && !isValidCoordinateValue(parsedCoordinates.lat)) {
          return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
        }
        if (cHasLng && !isValidCoordinateValue(parsedCoordinates.lng)) {
          return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
        }
        if ((cHasLat && !cHasLng) || (!cHasLat && cHasLng)) {
          return errorResponse(res, 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau.', [], 400);
        }
        if (parsedCoordinates.lat !== undefined) {
          targetLat = (parsedCoordinates.lat === '' || parsedCoordinates.lat === null) ? null : Number(parsedCoordinates.lat);
        }
        if (parsedCoordinates.lng !== undefined) {
          targetLng = (parsedCoordinates.lng === '' || parsedCoordinates.lng === null) ? null : Number(parsedCoordinates.lng);
        }
      } else {
        return errorResponse(res, 'Tọa độ không đúng định dạng.', [], 400);
      }
    }

    if (latitude !== undefined) {
      coordsTouched = true;
      if (latitude === '' || latitude === null) {
        targetLat = null;
      } else {
        if (!isValidCoordinateValue(latitude)) {
          return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
        }
        targetLat = Number(latitude);
      }
    }
    if (longitude !== undefined) {
      coordsTouched = true;
      if (longitude === '' || longitude === null) {
        targetLng = null;
      } else {
        if (!isValidCoordinateValue(longitude)) {
          return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
        }
        targetLng = Number(longitude);
      }
    }

    let effectiveLat = area.latitude;
    let effectiveLng = area.longitude;

    if (coordsTouched) {
      effectiveLat = targetLat !== undefined ? targetLat : area.latitude;
      effectiveLng = targetLng !== undefined ? targetLng : area.longitude;

      const hasEffLat = effectiveLat !== null && effectiveLat !== undefined;
      const hasEffLng = effectiveLng !== null && effectiveLng !== undefined;

      if ((hasEffLat && !hasEffLng) || (!hasEffLat && hasEffLng)) {
        return errorResponse(res, 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau.', [], 400);
      }

      if (hasEffLat && hasEffLng) {
        const numLat = Number(effectiveLat);
        const numLng = Number(effectiveLng);
        if (isNaN(numLat) || isNaN(numLng)) {
          return errorResponse(res, 'Tọa độ phải là số hợp lệ.', [], 400);
        }
        if (numLat < -90 || numLat > 90) {
          return errorResponse(res, 'Vĩ độ phải nằm trong khoảng từ -90 đến 90.', [], 400);
        }
        if (numLng < -180 || numLng > 180) {
          return errorResponse(res, 'Kinh độ phải nằm trong khoảng từ -180 đến 180.', [], 400);
        }
        effectiveLat = numLat;
        effectiveLng = numLng;
      }
    }

    if ((areaSize !== undefined || areaUnit !== undefined) && isAreaSizeTooLarge(areaSize ?? area.areaSize, areaUnit ?? area.areaUnit)) {
      return errorResponse(res, AREA_SIZE_TOO_LARGE, [], 400);
    }

    const finalStartDate = startDate !== undefined ? startDate : area.startDate;
    const finalExpectedHarvestDate = expectedHarvestDate !== undefined ? expectedHarvestDate : area.expectedHarvestDate;
    
    if (finalStartDate) {
      const startYear = new Date(finalStartDate).getFullYear();
      if (isNaN(startYear) || startYear < 1970 || startYear > 2100) {
        return errorResponse(res, 'Năm bắt đầu không hợp lệ (hợp lệ từ 1970 đến 2100).', [], 400);
      }
    }

    if (finalExpectedHarvestDate) {
      const harvestYear = new Date(finalExpectedHarvestDate).getFullYear();
      if (isNaN(harvestYear) || harvestYear < 1970 || harvestYear > 2100) {
        return errorResponse(res, 'Năm dự kiến thu hoạch không hợp lệ (hợp lệ từ 1970 đến 2100).', [], 400);
      }
    }

    if (finalStartDate && finalExpectedHarvestDate) {
      if (new Date(finalExpectedHarvestDate) < new Date(finalStartDate)) {
        return errorResponse(res, 'Ngày dự kiến thu hoạch phải lớn hơn hoặc bằng ngày bắt đầu.', [], 400);
      }
    }

    // Upload image if exists and Cloudinary is configured (AFTER coordinate validation)
    if (req.file) {
      const prepared = await prepareImages([req.file]);
      if (prepared.error) return errorResponse(res, prepared.error, [], prepared.status, prepared.code);

      const cloudinaryReady =
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET &&
        process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban';

      if (cloudinaryReady) {
        try {
          uploadedImage = await uploadImageBuffer(prepared.buffers[0]);
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
          return errorResponse(res, 'Lỗi upload ảnh. Vui lòng thử lại.', [], 400);
        }
      } else {
        return errorResponse(res, 'Thiếu cấu hình Cloudinary.', [], 400);
      }
    }

    // Update fields
    if (name !== undefined) area.name = name;
    if (cropType !== undefined) area.cropType = cropType;
    if (areaSize !== undefined) area.areaSize = Number(areaSize);
    if (areaUnit !== undefined) area.areaUnit = areaUnit;
    if (plantCount !== undefined) area.plantCount = plantCount === '' || plantCount === null ? null : Number(plantCount);
    if (location !== undefined) area.location = location;
    if (currentStage !== undefined && currentStage !== area.currentStage) {
      area.stageHistory.push({
        stage: currentStage,
        note: req.body.stageNote || '',
        updatedAt: new Date(),
        updatedBy: req.user._id,
      });
      area.currentStage = currentStage;
    }
    if (startDate !== undefined) area.startDate = startDate || null;
    if (expectedHarvestDate !== undefined) area.expectedHarvestDate = expectedHarvestDate || null;
    if (waterSource !== undefined) area.waterSource = waterSource || null;
    if (farmingMethod !== undefined) area.farmingMethod = farmingMethod || null;
    if (note !== undefined) area.note = note;

    if (coordsTouched) {
      area.latitude = effectiveLat != null ? Number(effectiveLat) : null;
      area.longitude = effectiveLng != null ? Number(effectiveLng) : null;
      area.coordinates = (effectiveLat != null && effectiveLng != null)
        ? { lat: Number(effectiveLat), lng: Number(effectiveLng) }
        : { lat: null, lng: null };
    }

    const oldPublicId = area.image?.publicId;
    // A new file wins over a removal request.
    const removeImage = !uploadedImage && [true, 'true'].includes(req.body.removeImage);

    if (uploadedImage) {
      area.image = uploadedImage;
    } else if (removeImage) {
      area.set('image', undefined);
    }

    const savedArea = await area.save();

    // Only after the record is saved: the replaced or removed image is no longer used
    if ((uploadedImage || removeImage) && oldPublicId) {
      try {
        await deleteImageByPublicId(oldPublicId);
      } catch (e) {
        console.error('Failed to delete old image:', e);
      }
    }

    // Prepare response object like getById
    const { _id, __v, ...rest } = savedArea.toObject();
    const mappedArea = { id: _id, ...rest, version: __v ?? 0 };

    return successResponse(res, 'Cập nhật khu canh tác thành công.', mappedArea, 200);
  } catch (error) {
    console.error('Update CultivationArea Error:', error);

    // Rollback image if savedArea failed
    await discardUnsavedImage(uploadedImage, req.user._id);

    // Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }

    if (isRecordConflict(error)) return errorResponse(res, RECORD_CONFLICT_MESSAGE, [], 409);

    return errorResponse(res, 'Lỗi hệ thống khi cập nhật khu canh tác.', [], 500);
  }
};

export const archiveCultivationArea = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, 'ID khu canh tác không hợp lệ.', [], 400);
    }

    const area = await CultivationArea.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác.', [], 404);
    }

    // Repeating a delete that already succeeded is not a conflict.
    const versionError = area.archivedAt ? null : checkArchiveVersion(area, req.body);
    if (versionError) return errorResponse(res, versionError.message, [], versionError.statusCode);

    area.status = 'archived';
    area.archivedAt = new Date();

    const savedArea = await area.save();

    const { _id, __v, ...rest } = savedArea.toObject();
    const mappedArea = { id: _id, ...rest, version: __v ?? 0 };

    return successResponse(res, 'Đã lưu trữ khu canh tác.', mappedArea, 200);
  } catch (error) {
    if (isRecordConflict(error)) return errorResponse(res, RECORD_CONFLICT_MESSAGE, [], 409);
    console.error('Archive CultivationArea Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lưu trữ khu canh tác.', [], 500);
  }
};
