import { getSummaryReportData, getDetailsReportData } from '../services/reportService.js';

export const getSummaryReport = async (req, res, next) => {
  try {
    const { cultivationAreaId, dateFrom, dateTo } = req.query;
    const userId = req.user._id;

    const reportData = await getSummaryReportData({
      userId,
      cultivationAreaId,
      dateFrom,
      dateTo
    });

    res.status(200).json({
      success: true,
      data: reportData
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

export const getDetailsReport = async (req, res, next) => {
  try {
    const { cultivationAreaId, dateFrom, dateTo, type, page, limit } = req.query;
    const userId = req.user._id;

    const detailsData = await getDetailsReportData({
      userId,
      cultivationAreaId,
      dateFrom,
      dateTo,
      type,
      page,
      limit
    });

    res.status(200).json({
      success: true,
      data: detailsData
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
