import { adminQuery, adminIdValid, adminBodyValid, adminUserFields, publicAdminUser, publicAdminOwner, escapeAdminSearch, adminDay } from '../utils/adminValidation.js';
import { feedbackBodyError, feedbackQuery, feedbackIdValid, publicFeedback, escapeFeedbackSearch } from '../utils/feedbackValidation.js';
import User from '../models/User.js';
import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';
import ActivityLog from '../models/ActivityLog.js';
import Feedback from '../models/Feedback.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      lockedUsers,
      recentUsers,
      totalCultivationAreas,
      totalExpenses,
      totalHarvests,
      totalFarmingLogs,
      totalDiagnoses
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: { $ne: 'admin' }, isActive: { $ne: false } }), // Active is true or undefined
      User.countDocuments({ role: { $ne: 'admin' }, isActive: false }),
      User.find({ role: { $ne: 'admin' } })
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .select(adminUserFields),
      CultivationArea.countDocuments({}),
      Expense.countDocuments({}),
      Harvest.countDocuments({}),
      FarmingLog.countDocuments({}),
      AiDiagnosis ? AiDiagnosis.countDocuments({}) : Promise.resolve(0)
    ]);

    return successResponse(res, 'Lấy thống kê thành công.', {
      users: {
        total: totalUsers,
        active: activeUsers,
        locked: lockedUsers
      },
      cultivationAreas: totalCultivationAreas,
      expenses: totalExpenses,
      harvests: totalHarvests,
      farmingLogs: totalFarmingLogs,
      diagnoses: totalDiagnoses,
      recentUsers: recentUsers.map(publicAdminUser)
    }, 200);

  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const parsed = adminQuery(req.query, 'users');
    if (parsed.error) return errorResponse(res, parsed.error, [], 400);
    const { page, limit, search, status, role, sort } = parsed;
    const skip = (page - 1) * limit;
    const query = {};

    // Search by fullName or email
    if (search) {
      query.$or = [
        { fullName: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { email: { $regex: escapeAdminSearch(search), $options: 'i' } }
      ];
    }

    // Filter by status
    if (status === 'active') {
      query.isActive = { $ne: false };
    } else if (status === 'locked') {
      query.isActive = false;
    }

    // Filter by role
    if (role) {
      query.role = role;
    }

    const [users, total] = await Promise.all([
      User.find(query).select(adminUserFields).sort(sort).skip(skip).limit(limit).lean(),
      User.countDocuments(query)
    ]);

    // Optimize: Count cultivation areas for the listed users
    const userIds = users.map(u => u._id);
    const areaCounts = await CultivationArea.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: '$user', count: { $sum: 1 } } }
    ]);
    
    const countMap = {};
    areaCounts.forEach(c => {
      countMap[c._id.toString()] = c.count;
    });

    const enrichedUsers = users.map(u => ({
      ...publicAdminUser(u),
      cultivationAreaCount: countMap[u._id.toString()] || 0
    }));

    return successResponse(res, 'Lấy danh sách người dùng thành công.', {
      users: enrichedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getUserDetails = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!adminIdValid(userId)) return errorResponse(res, 'ID khong hop le.', [], 400);
    const user = await User.findById(userId).select(adminUserFields).lean();

    if (!user) {
      return errorResponse(res, 'Không tìm thấy người dùng', [], 404);
    }

    const [cultivationAreas, expenses, harvests, farmingLogs] = await Promise.all([
      CultivationArea.countDocuments({ user: userId }),
      Expense.countDocuments({ user: userId }),
      Harvest.countDocuments({ user: userId }),
      FarmingLog.countDocuments({ user: userId }),
    ]);

    const userDetails = {
      ...publicAdminUser(user),
      stats: {
        cultivationAreas,
        expenses,
        harvests,
        farmingLogs
      }
    };

    return successResponse(res, 'Lấy thông tin người dùng thành công.', userDetails, 200);
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!adminIdValid(userId)) return errorResponse(res, 'ID khong hop le.', [], 400);
    if (!adminBodyValid(req.body)) return errorResponse(res, 'Du lieu khong hop le.', [], 400);
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return errorResponse(res, 'Dữ liệu không hợp lệ. isActive phải là boolean.', [], 400);
    }

    if (req.user._id.toString() === userId.toLowerCase()) {
      return errorResponse(res, 'Bạn không thể khóa hoặc thay đổi trạng thái của chính mình.', [], 403);
    }

    const user = await User.findById(userId);
    if (!user) {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }

    if (user.role === 'admin') {
      return errorResponse(res, 'Bạn không thể khóa tài khoản quản trị viên khác.', [], 403);
    }

    user.isActive = isActive;
    await user.save();

    try {
      await ActivityLog.create({
        actor: req.user._id,
        actorName: req.user.fullName,
        actorEmail: req.user.email,
        action: isActive ? 'USER_UNLOCKED' : 'USER_LOCKED',
        targetType: 'USER',
        targetId: user._id,
        targetName: user.fullName || user.email,
        description: `Admin đã ${isActive ? 'mở khóa' : 'khóa'} tài khoản người dùng`,
        metadata: {
          userRole: user.role,
        },
        ipAddress: req.ip || req.connection?.remoteAddress || '',
        userAgent: req.headers['user-agent'] || '',
      });
    } catch (logError) {
      console.error('Lỗi khi ghi log hoạt động:', logError);
    }

    return successResponse(res, `Đã ${isActive ? 'mở khóa' : 'khóa'} tài khoản thành công.`, {
      id: user._id,
      isActive: user.isActive
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getCultivationAreas = async (req, res, next) => {
  try {
    const parsed = adminQuery(req.query, 'areas');
    if (parsed.error) return errorResponse(res, parsed.error, [], 400);
    const { page, limit, search, status, cropType, sort } = parsed;
    const ownerId = parsed.owner || '';
    const skip = (page - 1) * limit;
    const query = {};

    if (search) {
      const matchingUsers = await User.find({
        $or: [
          { fullName: { $regex: escapeAdminSearch(search), $options: 'i' } },
          { email: { $regex: escapeAdminSearch(search), $options: 'i' } }
        ]
      }).select('_id');
      const userIds = matchingUsers.map(u => u._id);

      query.$or = [
        { name: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { location: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { user: { $in: userIds } }
      ];
    }

    if (status) query.status = status;
    if (cropType) query.cropType = cropType;
    if (ownerId) query.user = ownerId;

    const [cultivationAreas, total] = await Promise.all([
      CultivationArea.find(query)
        .populate('user', 'fullName email')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      CultivationArea.countDocuments(query)
    ]);

    const formattedAreas = cultivationAreas.map(area => ({
      _id: area._id,
      name: area.name,
      cropType: area.cropType,
      areaSize: area.areaSize,
      areaUnit: area.areaUnit,
      location: area.location,
      currentStage: area.currentStage,
      description: area.note,
      archivedAt: area.archivedAt,
      createdAt: area.createdAt,
      updatedAt: area.updatedAt,
      status: area.status,
      owner: publicAdminOwner(area.user)
    }));

    return successResponse(res, 'Lấy danh sách khu canh tác thành công.', {
      cultivationAreas: formattedAreas,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getCultivationAreaDetails = async (req, res, next) => {
  try {
    const areaId = req.params.id;
    if (!adminIdValid(areaId)) return errorResponse(res, 'ID khong hop le.', [], 400);
    const area = await CultivationArea.findById(areaId)
      .populate('user', 'fullName email phone')
      .lean();

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác', [], 404);
    }

    const [totalExpenses, totalHarvests, yieldsData, totalFarmingLogs] = await Promise.all([
      Expense.aggregate([
        { $match: { cultivationArea: area._id, archivedAt: null } },
        { $group: { _id: null, count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
      ]),
      Harvest.aggregate([
        { $match: { cultivationArea: area._id, archivedAt: null } },
        { $group: { _id: null, count: { $sum: 1 }, totalRevenue: { $sum: '$totalRevenue' } } }
      ]),
      Harvest.aggregate([
        { $match: { cultivationArea: area._id, archivedAt: null } },
        { $group: { _id: '$unit', totalYield: { $sum: '$quantity' } } }
      ]),
      FarmingLog.countDocuments({ cultivationArea: area._id, archivedAt: null })
    ]);

    const expenseCount = totalExpenses.length > 0 ? totalExpenses[0].count : 0;
    const expenseSum = totalExpenses.length > 0 ? totalExpenses[0].totalAmount : 0;
    const harvestCount = totalHarvests.length > 0 ? totalHarvests[0].count : 0;
    const revenueSum = totalHarvests.length > 0 ? totalHarvests[0].totalRevenue : 0;
    const yieldsByUnit = yieldsData.map(y => ({ unit: y._id, total: y.totalYield }));

    const areaDetails = {
      ...area,
      user: undefined,
      description: area.note,
      owner: publicAdminOwner(area.user, true),
      stats: {
        totalExpenseCount: expenseCount,
        totalExpenseAmount: expenseSum,
        totalHarvestCount: harvestCount,
        totalRevenue: revenueSum,
        yieldsByUnit,
        totalFarmingLogs
      }
    };
    
    delete areaDetails.user;

    return successResponse(res, 'Lấy chi tiết khu canh tác thành công.', areaDetails, 200);
  } catch (error) {
    next(error);
  }
};

export const getActivities = async (req, res, next) => {
  try {
    const parsed = adminQuery(req.query, 'activities');
    if (parsed.error) return errorResponse(res, parsed.error, [], 400);
    const { page, limit, search, action, actor, dateFrom, dateTo, sort } = parsed;
    const skip = (page - 1) * limit;
    const query = {};

    if (search) {
      query.$or = [
        { actorName: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { actorEmail: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { targetName: { $regex: escapeAdminSearch(search), $options: 'i' } },
        { description: { $regex: escapeAdminSearch(search), $options: 'i' } }
      ];
    }

    if (action) query.action = action;
    if (actor) query.actor = actor;

    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = adminDay(dateFrom);
      if (dateTo) query.createdAt.$lte = adminDay(dateTo, true);
    }

    const [activities, total] = await Promise.all([
      ActivityLog.find(query).sort(sort).skip(skip).limit(limit).lean(),
      ActivityLog.countDocuments(query)
    ]);

    return successResponse(res, 'Lấy danh sách hoạt động thành công.', {
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getActivityDetails = async (req, res, next) => {
  try {
    const activityId = req.params.id;
    if (!adminIdValid(activityId)) return errorResponse(res, 'ID khong hop le.', [], 400);
    const activity = await ActivityLog.findById(activityId).lean();

    if (!activity) {
      return errorResponse(res, 'Không tìm thấy nhật ký hoạt động', [], 404);
    }

    return successResponse(res, 'Lấy chi tiết hoạt động thành công.', activity, 200);
  } catch (error) {
    next(error);
  }
};

export const getAllFeedback = async (req, res, next) => {
  try {
    const parsed = feedbackQuery(req.query);
    if (parsed.error) return errorResponse(res, parsed.error, [], 400);
    const { page, limit, search, status, category, sort } = parsed;
    const query = {};
    if (search) query.$or = [
      { subject: { $regex: escapeFeedbackSearch(search), $options: 'i' } },
      { contactEmail: { $regex: escapeFeedbackSearch(search), $options: 'i' } },
    ];
    if (status) query.status = status;
    if (category) query.category = category;
    const [feedbacks, total] = await Promise.all([
      Feedback.find(query).populate('user', 'fullName email').sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Feedback.countDocuments(query),
    ]);
    return successResponse(res, 'Lấy danh sách phản hồi thành công.', {
      feedbacks: feedbacks.map(row => publicFeedback(row)),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    }, 200);
  } catch (error) { return next(error); }
};

export const getFeedbackById = async (req, res, next) => {
  try {
    if (!feedbackIdValid(req.params.id)) return errorResponse(res, 'ID phản hồi không hợp lệ.', [], 400);
    const feedback = await Feedback.findById(req.params.id).populate('user', 'fullName email phone').lean();
    if (!feedback) return errorResponse(res, 'Không tìm thấy phản hồi', [], 404);
    return successResponse(res, 'Lấy chi tiết phản hồi thành công.', publicFeedback(feedback, true), 200);
  } catch (error) { return next(error); }
};

export const updateFeedbackStatus = async (req, res, next) => {
  try {
    if (!feedbackIdValid(req.params.id)) return errorResponse(res, 'ID phản hồi không hợp lệ.', [], 400);
    const validationError = feedbackBodyError(req.body, true);
    if (validationError) return errorResponse(res, validationError, [], 400);
    const { status, adminNote } = req.body;
    
    if (!status) {
      return errorResponse(res, 'Vui lòng cung cấp trạng thái cần cập nhật', [], 400);
    }

    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return errorResponse(res, 'Không tìm thấy phản hồi', [], 404);
    }

    feedback.status = status;
    if (adminNote !== undefined) {
      feedback.adminNote = adminNote;
    }
    if (status === 'RESOLVED' || status === 'CLOSED') {
      feedback.resolvedAt = new Date();
    }

    await feedback.save();

    // Log the activity
    try {
      await ActivityLog.create({
        actor: req.user._id,
        actorName: req.user.fullName,
        actorEmail: req.user.email,
        action: adminNote ? 'FEEDBACK_RESPONDED' : 'FEEDBACK_STATUS_UPDATED',
        targetType: 'FEEDBACK',
        targetId: feedback._id,
        targetName: feedback.subject,
        description: `Admin đã cập nhật phản hồi sang trạng thái ${status}`,
        ipAddress: req.ip || req.connection?.remoteAddress || '',
        userAgent: req.headers['user-agent'] || ''
      });
    } catch (logError) {
      console.error('Lỗi khi ghi log hoạt động:', logError);
    }

    return successResponse(res, 'Cập nhật trạng thái phản hồi thành công.', feedback, 200);
  } catch (error) {
    next(error);
  }
};
