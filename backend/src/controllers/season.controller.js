import mongoose from 'mongoose';
import Season from '../models/Season.js';
import CultivationArea from '../models/CultivationArea.js';
import { searchFilter } from '../utils/searchPattern.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { checkArchiveVersion } from '../utils/recordVersion.js';
import { withDraftCreation } from '../utils/draftSubmission.js';
import { seasonBody, seasonQuery, seasonInputError } from '../utils/seasonValidation.js';
const notFound = () => Object.assign(seasonInputError('Kh\u00f4ng t\u00ecm th\u1ea5y m\u00f9a v\u1ee5 ho\u1eb7c khu canh t\u00e1c.'), {
  status: 404
});
async function parent(req) {
  const id = req.params.cultivationAreaId;
  if (!mongoose.Types.ObjectId.isValid(id)) throw seasonInputError('ID kh\u00f4ng h\u1ee3p l\u1ec7.');
  const area = await CultivationArea.findOne({
    _id: id,
    user: req.user._id,
    status: {
      $ne: 'archived'
    }
  });
  if (!area) throw notFound();
  return area;
}
async function ownedSeason(req) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) throw seasonInputError('ID kh\u00f4ng h\u1ee3p l\u1ec7.');
  await parent(req);
  const season = await Season.findOne({
    _id: req.params.id,
    cultivationArea: req.params.cultivationAreaId,
    user: req.user._id,
    archivedAt: null
  });
  if (!season) throw notFound();
  return season;
}
function failure(res, error) {
  if (error.seasonPublic) return errorResponse(res, error.message, [], error.status);
  if (error.name === 'ValidationError') return errorResponse(res, 'D\u1eef li\u1ec7u m\u00f9a v\u1ee5 kh\u00f4ng h\u1ee3p l\u1ec7.', [], 400);
  if (error.name === 'VersionError' || error.name === 'DocumentNotFoundError') return errorResponse(res, 'M\u00f9a v\u1ee5 \u0111\u00e3 thay \u0111\u1ed5i. Vui l\u00f2ng t\u1ea3i l\u1ea1i tr\u01b0\u1edbc khi l\u01b0u.', [], 409);
  console.error('Season operation failed', {
    code: 'INTERNAL_ERROR'
  });
  return errorResponse(res, 'Kh\u00f4ng th\u1ec3 x\u1eed l\u00fd m\u00f9a v\u1ee5. Vui l\u00f2ng th\u1eed l\u1ea1i.', [], 500);
}
export const createSeason = withDraftCreation(Season, 'SEASON', async (req, res) => {
  try {
    const area = await parent(req),
      input = seasonBody(req.body),
      season = await Season.create({
        ...(req.draftSubmission ? { _id: req.draftSubmission.recordId } : {}),
        ...input,
        user: req.user._id,
        cultivationArea: area._id,
        cropType: input.cropType ?? area.cropType,
        estimatedBudget: input.estimatedBudget ?? 0
      });
    return successResponse(res, 'T\u1ea1o m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng.', season, 201);
  } catch (e) {
    return failure(res, e);
  }
});
export const getSeasons = async (req, res) => {
  try {
    await parent(req);
    const {
        page,
        limit,
        sort
      } = seasonQuery(req.query),
      filter = {
        user: req.user._id,
        cultivationArea: req.params.cultivationAreaId,
        archivedAt: null
      };
    for (const field of ['status', 'cropType']) if (req.query[field]) filter[field] = req.query[field];
    Object.assign(filter, searchFilter(req.query.search, ['name', 'seasonCode']));
    const totalItems = await Season.countDocuments(filter),
      totalPages = Math.ceil(totalItems / limit),
      rows = await Season.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean();
    const items = rows.map(({
      _id,
      __v,
      ...rest
    }) => ({
      id: _id,
      ...rest,
      version: __v
    }));
    return successResponse(res, 'L\u1ea5y danh s\u00e1ch m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng.', {
      items,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (e) {
    return failure(res, e);
  }
};
export const getSeasonById = async (req, res) => {
  try {
    const season = await ownedSeason(req);
    await season.populate('cultivationArea', 'name cropType location');
    return successResponse(res, 'L\u1ea5y chi ti\u1ebft m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng.', season);
  } catch (e) {
    return failure(res, e);
  }
};
export const updateSeason = async (req, res) => {
  try {
    const season = await ownedSeason(req);
    const version = req.body?.version;
    if (!Number.isSafeInteger(version) || version < 0) {
      throw seasonInputError('Thiếu hoặc sai phiên bản mùa vụ. Vui lòng tải lại bản mới trước khi lưu.');
    }
    if (version !== season.__v) {
      return errorResponse(res, 'Mùa vụ đã thay đổi ở nơi khác. Vui lòng tải lại bản mới và kiểm tra trước khi lưu.', [], 409);
    }
    Object.assign(season, seasonBody(req.body, true));
    await season.save();
    return successResponse(res, 'C\u1eadp nh\u1eadt m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng.', season);
  } catch (e) {
    return failure(res, e);
  }
};
export const archiveSeason = async (req, res) => {
  try {
    const season = await ownedSeason(req);
    const versionError = checkArchiveVersion(season, req.body);
    if (versionError) return errorResponse(res, versionError.message, [], versionError.statusCode);
    season.archivedAt = new Date();
    await season.save();
    return successResponse(res, '\u0110\u00e3 l\u01b0u tr\u1eef m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng.');
  } catch (e) {
    return failure(res, e);
  }
};
