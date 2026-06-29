import { generateOverviewReport } from '../services/reportService.js';

export const getOverviewReport = async (req, res, next) => {
  try {
    const { period, cultivationAreaId, cropType } = req.query;
    const userId = req.user._id;
    const userFullName = req.user.fullName;

    const reportData = await generateOverviewReport({
      userId,
      period,
      cultivationAreaId,
      cropType,
      userFullName
    });

    res.status(200).json({
      success: true,
      message: 'Lấy báo cáo tổng quan thành công.',
      data: reportData
    });
  } catch (error) {
    next(error);
  }
};
