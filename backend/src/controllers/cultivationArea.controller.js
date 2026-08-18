import mongoose from 'mongoose';
import CultivationArea from '../models/CultivationArea.js';
import { uploadImageBuffer, deleteImageByPublicId } from '../services/cloudinaryService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const createCultivationArea = async (req, res) => {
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

    // Basic required field checks handled mostly by Mongoose, but we can do quick validation
    if (!name || !cropType || !areaSize || !location || !currentStage) {
      return errorResponse(res, 'Vui lòng điền đầy đủ thông tin bắt buộc.', [], 400);
    }

    if (Number(areaSize) <= 0) {
      return errorResponse(res, 'Diện tích phải lớn hơn 0.', [], 400);
    }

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

    // Upload image if exists and Cloudinary is configured
    if (req.file) {
      const cloudinaryReady =
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET &&
        process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban';

      if (cloudinaryReady) {
        try {
          uploadedImage = await uploadImageBuffer(req.file.buffer);
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
          return errorResponse(res, 'Lỗi upload ảnh. Vui lòng thử lại.', [], 400);
        }
      } else {
        console.warn('[CultivationArea] Cloudinary chưa được cấu hình — bỏ qua upload ảnh, tạo khu canh tác không có ảnh.');
      }
    }

    let finalLat = latitude !== undefined && latitude !== '' && latitude !== null ? Number(latitude) : null;
    let finalLng = longitude !== undefined && longitude !== '' && longitude !== null ? Number(longitude) : null;

    let finalCoordinates = parsedCoordinates || null;
    if (finalLat != null && finalLng != null) {
      finalCoordinates = { lat: finalLat, lng: finalLng };
    } else if (finalCoordinates && finalCoordinates.lat != null && finalCoordinates.lng != null) {
      finalLat = Number(finalCoordinates.lat);
      finalLng = Number(finalCoordinates.lng);
    } else {
      finalCoordinates = { lat: null, lng: null };
      finalLat = null;
      finalLng = null;
    }

    const cultivationAreaData = {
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
    if (uploadedImage && uploadedImage.publicId) {
      await deleteImageByPublicId(uploadedImage.publicId);
    }

    // Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }

    return errorResponse(res, 'Lỗi hệ thống khi tạo khu canh tác.', [], 500);
  }
};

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

    const filter = { user: req.user._id };

    // Filter by status
    if (status) {
      if (['active', 'paused', 'archived'].includes(status)) {
        filter.status = status;
      }
    } else {
      filter.status = { $ne: 'archived' };
    }

    if (cropType) filter.cropType = cropType;
    if (currentStage) filter.currentStage = currentStage;

    // Search by name or location
    if (search) {
      const searchStr = search.trim().substring(0, 100);
      const searchRegex = new RegExp(searchStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');
      filter.$or = [
        { name: searchRegex },
        { location: searchRegex },
      ];
    }

    // Pagination
    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = Math.min(parseInt(limit, 10) || 10, 50);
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
      .sort(sortOption)
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Map `_id` to `id` and remove internal Mongoose fields since we used lean()
    const mappedItems = areas.map((area) => {
      const { _id, __v, ...rest } = area;
      return { id: _id, ...rest, version: __v };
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
    const mappedArea = { id: _id, ...rest, version: __v };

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

    if (areaSize !== undefined && Number(areaSize) <= 0) {
      return errorResponse(res, 'Diện tích phải lớn hơn 0.', [], 400);
    }

    // Parse coordinates if they are sent as string
    let parsedCoordinates = coordinates !== undefined ? coordinates : area.coordinates;
    if (typeof coordinates === 'string') {
      try {
        parsedCoordinates = JSON.parse(coordinates);
      } catch (e) {
        return errorResponse(res, 'Tọa độ không đúng định dạng.', [], 400);
      }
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

    // Upload image if exists and Cloudinary is configured
    if (req.file) {
      const cloudinaryReady =
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET &&
        process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban';

      if (cloudinaryReady) {
        try {
          uploadedImage = await uploadImageBuffer(req.file.buffer);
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

    if (latitude !== undefined || longitude !== undefined || coordinates !== undefined) {
      let finalLat = latitude !== undefined ? (latitude === '' || latitude === null ? null : Number(latitude)) : area.latitude;
      let finalLng = longitude !== undefined ? (longitude === '' || longitude === null ? null : Number(longitude)) : area.longitude;

      let finalCoords = parsedCoordinates !== undefined ? parsedCoordinates : area.coordinates;
      if (finalLat != null && finalLng != null) {
        finalCoords = { lat: finalLat, lng: finalLng };
      } else if (finalCoords && finalCoords.lat != null && finalCoords.lng != null && (finalLat == null || finalLng == null) && latitude === undefined && longitude === undefined) {
        finalLat = Number(finalCoords.lat);
        finalLng = Number(finalCoords.lng);
      } else {
        finalCoords = { lat: null, lng: null };
        finalLat = null;
        finalLng = null;
      }
      area.latitude = finalLat;
      area.longitude = finalLng;
      area.coordinates = finalCoords;
    }

    const oldImage = area.image;

    if (uploadedImage) {
      area.image = uploadedImage;
    }

    const savedArea = await area.save();

    // If success and old image had publicId, delete it
    if (uploadedImage && oldImage && oldImage.publicId) {
      try {
        await deleteImageByPublicId(oldImage.publicId);
      } catch (e) {
        console.error('Failed to delete old image:', e);
      }
    }

    // Prepare response object like getById
    const { _id, __v, ...rest } = savedArea.toObject();
    const mappedArea = { id: _id, ...rest, version: __v };

    return successResponse(res, 'Cập nhật khu canh tác thành công.', mappedArea, 200);
  } catch (error) {
    console.error('Update CultivationArea Error:', error);

    // Rollback image if savedArea failed
    if (uploadedImage && uploadedImage.publicId) {
      try {
        await deleteImageByPublicId(uploadedImage.publicId);
      } catch (e) {
        console.error('Failed to rollback image:', e);
      }
    }

    // Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return errorResponse(res, messages.join(', '), [], 400);
    }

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

    area.status = 'archived';
    area.archivedAt = new Date();

    const savedArea = await area.save();

    const { _id, __v, ...rest } = savedArea.toObject();
    const mappedArea = { id: _id, ...rest, version: __v };

    return successResponse(res, 'Đã lưu trữ khu canh tác.', mappedArea, 200);
  } catch (error) {
    console.error('Archive CultivationArea Error:', error);
    return errorResponse(res, 'Lỗi hệ thống khi lưu trữ khu canh tác.', [], 500);
  }
};
