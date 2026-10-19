import mongoose from 'mongoose';
import Season from '../models/Season.js';

/** Validate an optional season reference without restricting its lifecycle status. */
export const validateSeasonRelation = async ({ seasonId, cultivationAreaId, userId }) => {
  if (seasonId === undefined || seasonId === null || seasonId === '') {
    return { value: null };
  }

  if (typeof seasonId !== 'string' || !mongoose.Types.ObjectId.isValid(seasonId)) {
    return { error: 'ID mùa vụ không hợp lệ.', statusCode: 400 };
  }

  const season = await Season.findOne({
    _id: seasonId,
    user: userId,
    cultivationArea: cultivationAreaId,
  });

  if (!season) {
    return {
      error: 'Mùa vụ không tồn tại hoặc không thuộc khu canh tác của bạn.',
      statusCode: 404,
    };
  }

  if (season.archivedAt) {
    return { error: 'Mùa vụ đã được lưu trữ.', statusCode: 400 };
  }

  return { value: season._id };
};
