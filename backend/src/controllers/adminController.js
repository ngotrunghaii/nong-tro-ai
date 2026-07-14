import User from '../models/User.js';
import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';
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
        .sort({ createdAt: -1 })
        .limit(5)
        .select('-password'),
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
      recentUsers
    }, 200);

  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const status = req.query.status || '';
    const role = req.query.role || '';
    const sort = req.query.sort || '-createdAt';

    const skip = (page - 1) * limit;
    const query = {};

    // Search by fullName or email
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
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
      User.find(query).select('-password').sort(sort).skip(skip).limit(limit).lean(),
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
      ...u,
      cultivationAreaCount: countMap[u._id.toString()] || 0
    }));

    return successResponse(res, 'Lấy danh sách người dùng thành công.', {
      users: enrichedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getUserDetails = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId).select('-password').lean();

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
      ...user,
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
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return errorResponse(res, 'Dữ liệu không hợp lệ. isActive phải là boolean.', [], 400);
    }

    if (req.user._id.toString() === userId) {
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
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const status = req.query.status || '';
    const cropType = req.query.cropType || '';
    const ownerId = req.query.owner || '';
    const sort = req.query.sort || '-createdAt';

    const skip = (page - 1) * limit;
    const query = {};

    if (search) {
      const matchingUsers = await User.find({
        $or: [
          { fullName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      const userIds = matchingUsers.map(u => u._id);

      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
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
      archivedAt: area.archivedAt,
      createdAt: area.createdAt,
      status: area.status,
      owner: area.user
    }));

    return successResponse(res, 'Lấy danh sách khu canh tác thành công.', {
      cultivationAreas: formattedAreas,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }, 200);
  } catch (error) {
    next(error);
  }
};

export const getCultivationAreaDetails = async (req, res, next) => {
  try {
    const areaId = req.params.id;
    const area = await CultivationArea.findById(areaId)
      .populate('user', 'fullName email phone')
      .lean();

    if (!area) {
      return errorResponse(res, 'Không tìm thấy khu canh tác', [], 404);
    }

    const [totalExpenses, totalHarvests, totalFarmingLogs] = await Promise.all([
      Expense.aggregate([
        { $match: { cultivationArea: area._id } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Harvest.aggregate([
        { $match: { cultivationArea: area._id } },
        { $group: { _id: null, count: { $sum: 1 }, totalYield: { $sum: '$quantity' } } }
      ]),
      FarmingLog.countDocuments({ cultivationArea: area._id })
    ]);

    const expenseSum = totalExpenses.length > 0 ? totalExpenses[0].total : 0;
    const harvestCount = totalHarvests.length > 0 ? totalHarvests[0].count : 0;
    const yieldSum = totalHarvests.length > 0 ? totalHarvests[0].totalYield : 0;

    const areaDetails = {
      ...area,
      owner: area.user,
      stats: {
        totalExpenses: expenseSum,
        totalHarvests: harvestCount,
        totalYield: yieldSum,
        totalFarmingLogs
      }
    };
    
    delete areaDetails.user;

    return successResponse(res, 'Lấy chi tiết khu canh tác thành công.', areaDetails, 200);
  } catch (error) {
    next(error);
  }
};
