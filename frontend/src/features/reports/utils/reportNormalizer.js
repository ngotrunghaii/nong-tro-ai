import {
  HARVEST_UNIT_KG_FACTORS,
  summarizeHarvestQuantities,
  formatHarvestQuantitySummary,
} from '../../../utils/harvestUnits';

/**
 * reportNormalizer.js
 * Chuẩn hóa toàn bộ dữ liệu báo cáo từ API summary / details để dùng chung cho cả PDF và Excel.
 * Đảm bảo: Lọc chính xác theo khu canh tác (cultivationAreaId) và thời gian, không để rò rỉ dữ liệu khu khác.
 */

// Bảng dịch danh mục cây trồng
export const CROP_TYPE_NAMES = {
  durian: 'Sầu riêng',
  rice: 'Lúa',
  cassava: 'Sắn / Mì',
  corn: 'Bắp / Ngô',
  vegetable: 'Rau màu',
  fruit: 'Cây ăn trái',
  coffee: 'Cà phê',
  pepper: 'Hồ tiêu',
  other: 'Khác'
};

// Bảng dịch giai đoạn sinh trưởng
export const STAGE_NAMES = {
  planning: 'Kế hoạch',
  seedling: 'Cây giống / Mạ',
  growing: 'Đang sinh trưởng',
  flowering: 'Ra hoa / Nuôi quả',
  harvesting: 'Đang thu hoạch',
  completed: 'Hoàn thành vụ'
};

// Bảng dịch danh mục chi phí
export const EXPENSE_CATEGORY_NAMES = {
  fertilizer: 'Phân bón',
  pesticide: 'Thuốc BVTV',
  seed: 'Giống cây',
  labor: 'Nhân công',
  irrigation: 'Tưới tiêu',
  fuel: 'Nhiên liệu / Xăng dầu',
  equipment: 'Máy móc / Thiết bị',
  rent: 'Thuê đất / Thuê máy',
  maintenance: 'Bảo trì / Sửa chữa',
  transport: 'Vận chuyển',
  other: 'Chi phí khác'
};

// Bảng dịch phương thức thanh toán
export const PAYMENT_METHOD_NAMES = {
  cash: 'Tiền mặt',
  bank_transfer: 'Chuyển khoản',
  other: 'Khác'
};

// Bảng dịch chất lượng nông sản
export const QUALITY_NAMES = {
  excellent: 'Loại 1 (Xuất sắc)',
  good: 'Loại 2 (Tốt)',
  average: 'Loại 3 (Trung bình)',
  poor: 'Kém / Dạt',
  unknown: 'Chưa phân loại'
};

// Bảng dịch đơn vị sản lượng
export const UNIT_NAMES = {
  kg: 'kg',
  ton: 'tấn',
  quintal: 'tạ',
  bag: 'bao',
  piece: 'trái / quả',
  other: 'đơn vị'
};

export const parseMoneyToNumber = (val) => {
  if (!val && val !== 0) return 0;
  if (typeof val === 'number') return val;
  return Number(val.toString().replace(/[^0-9.-]+/g, '')) || 0;
};

export const formatMoneyVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  }).format(amount || 0);
};

const reportDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const reportDateParts = value => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(reportDateTime.formatToParts(date).map(p => [p.type, p.value]));
};
export const formatDateVN = value => {
  const p = reportDateParts(value);
  return p ? p.day + '/' + p.month + '/' + p.year : '-';
};
export const formatDateTimeVN = (value = new Date()) => {
  const p = reportDateParts(value);
  return p ? p.day + '/' + p.month + '/' + p.year + ' ' + p.hour + ':' + p.minute : '-';
};
// Excel has no timezone: store midnight for the same UTC+7 calendar date rendered by PDF.
export const toExcelReportDate = value => {
  const p = reportDateParts(value);
  return p ? new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day))) : null;
};

/**
 * Gom và chuẩn hóa toàn bộ dữ liệu báo cáo
 * @param {Object} rawReportData - Dữ liệu thô từ API / state
 * @param {Object} customFilters - Bộ lọc người dùng đang chọn (cultivationAreaId, dateFrom, dateTo, period, area)
 */
export const normalizeReportData = (rawReportData = {}, customFilters = {}) => {
  const filters = {
    ...(rawReportData?.filters || {}),
    ...(customFilters || {})
  };

  const selectedAreaId = filters.cultivationAreaId || filters.areaId;
  const isFilteringSingleArea = selectedAreaId && selectedAreaId !== 'all';

  const rawAreas = rawReportData?.areas || rawReportData?.cultivationAreas || [];
  const rawExpenses = rawReportData?.expenses || rawReportData?.recentExpenses || [];
  const rawHarvests = rawReportData?.harvests || rawReportData?.recentHarvests || [];

  // 1. Lọc Danh sách Khu canh tác
  let filteredAreas = rawAreas;
  let targetArea = null;

  if (isFilteringSingleArea) {
    targetArea = rawAreas.find(
      (a) => String(a.id || a._id) === String(selectedAreaId)
    );
    filteredAreas = targetArea ? [targetArea] : [];
  }

  // 2. Lọc Danh sách Chi phí theo khu vực đã chọn
  let filteredExpenses = rawExpenses;
  if (isFilteringSingleArea) {
    filteredExpenses = rawExpenses.filter((exp) => {
      const expAreaId =
        exp.cultivationArea?._id ||
        exp.cultivationArea?.id ||
        (typeof exp.cultivationArea === 'string' ? exp.cultivationArea : null);
      if (expAreaId) {
        return String(expAreaId) === String(selectedAreaId);
      }
      if (targetArea && targetArea.name) {
        const expAreaName = exp.cultivationArea?.name || exp.areaName || '';
        if (expAreaName === targetArea.name) return true;
      }
      return false;
    });
  }

  // 3. Lọc Danh sách Thu hoạch theo khu vực đã chọn
  let filteredHarvests = rawHarvests;
  if (isFilteringSingleArea) {
    filteredHarvests = rawHarvests.filter((har) => {
      const harAreaId =
        har.cultivationArea?._id ||
        har.cultivationArea?.id ||
        (typeof har.cultivationArea === 'string' ? har.cultivationArea : null);
      if (harAreaId) {
        return String(harAreaId) === String(selectedAreaId);
      }
      if (targetArea && targetArea.name) {
        const harAreaName = har.cultivationArea?.name || har.areaName || '';
        if (harAreaName === targetArea.name) return true;
      }
      return false;
    });
  }

  // 3.1. Lọc theo Khoảng thời gian (dateFrom, dateTo)
  const hasDateFilter = Boolean(filters.dateFrom || filters.dateTo);
  const filterDateFrom = filters.dateFrom ? new Date(filters.dateFrom) : null;
  const filterDateTo = filters.dateTo ? new Date(filters.dateTo) : null;
  if (filterDateTo) filterDateTo.setUTCHours(23, 59, 59, 999);

  if (hasDateFilter) {
    filteredExpenses = filteredExpenses.filter((exp) => {
      const dateVal = exp.expenseDate || exp.date;
      if (!dateVal) return false;
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return false;
      if (filterDateFrom && d < filterDateFrom) return false;
      if (filterDateTo && d > filterDateTo) return false;
      return true;
    });

    filteredHarvests = filteredHarvests.filter((har) => {
      const dateVal = har.harvestDate || har.date;
      if (!dateVal) return false;
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return false;
      if (filterDateFrom && d < filterDateFrom) return false;
      if (filterDateTo && d > filterDateTo) return false;
      return true;
    });
  }

  const isCustomFiltered = isFilteringSingleArea || hasDateFilter;

  // 4. Tính toán Chỉ số Tài chính từ dữ liệu đã lọc
  let totalExpenses = 0;
  filteredExpenses.forEach((exp) => {
    totalExpenses += parseMoneyToNumber(exp.amount);
  });

  let totalRevenue = 0;
  filteredHarvests.forEach((har) => {
    const rev =
      har.totalRevenue !== undefined && har.totalRevenue !== null
        ? parseMoneyToNumber(har.totalRevenue)
        : (Number(har.quantity) || 0) * parseMoneyToNumber(har.unitPrice);
    totalRevenue += rev;
  });

  // Nếu backend summary đã có và không có bất kỳ bộ lọc tùy chỉnh nào, có thể dùng backend summary
  const backendSummary = rawReportData?.summary || {};
  if (!isCustomFiltered && backendSummary.totalExpenses !== undefined) {
    totalExpenses = parseMoneyToNumber(backendSummary.totalExpenses);
    totalRevenue = parseMoneyToNumber(backendSummary.totalRevenue);
  }

  const netProfit = totalRevenue - totalExpenses;
  const profitMargin =
    totalRevenue > 0
      ? Number(((netProfit / totalRevenue) * 100).toFixed(2))
      : 0;
  const roi =
    totalExpenses > 0
      ? Number(((netProfit / totalExpenses) * 100).toFixed(2))
      : 0;

  const expenseCount = filteredExpenses.length;
  const harvestCount = filteredHarvests.length;

  // Trạng thái tài chính
  let status = 'NO_DATA';
  if (totalRevenue > 0 || totalExpenses > 0 || expenseCount > 0 || harvestCount > 0) {
    if (netProfit > 0) {
      status = 'PROFITABLE';
    } else if (netProfit < 0) {
      status = 'LOSS';
    } else {
      status = 'BREAK_EVEN';
    }
  }

  // 5. Tính toán Tổng hợp Sản lượng thu hoạch từ danh sách đã lọc
  const harvestUnitMap = {};
  filteredHarvests.forEach((har) => {
    const rawUnit = har.unit || 'kg';
    const unitName = UNIT_NAMES[rawUnit] || rawUnit;
    const qty = Number(har.quantity) || 0;
    harvestUnitMap[unitName] = (harvestUnitMap[unitName] || 0) + qty;
  });

  let harvestQuantities = Object.entries(harvestUnitMap).map(([unit, qty]) => ({
    unit,
    quantity: qty,
    formatted: `${qty.toLocaleString('vi-VN')} ${unit}`
  }));

  if (harvestQuantities.length === 0 && rawReportData?.harvestQuantities?.length > 0 && !isCustomFiltered) {
    harvestQuantities = rawReportData.harvestQuantities.map((item) => ({
      unit: UNIT_NAMES[item.unit] || item.unit || 'kg',
      quantity: item.quantity || 0,
      formatted: `${(item.quantity || 0).toLocaleString('vi-VN')} ${UNIT_NAMES[item.unit] || item.unit || 'kg'}`
    }));
  }

  const rawHarvestQuantityEntries =
    filteredHarvests.length > 0
      ? filteredHarvests.map((har) => ({ unit: har.unit || 'kg', quantity: Number(har.quantity) || 0 }))
      : !isCustomFiltered && rawReportData?.harvestQuantities?.length > 0
        ? rawReportData.harvestQuantities.map((item) => ({ unit: item.unit || 'kg', quantity: Number(item.quantity) || 0 }))
        : [];
  const yieldSummary = summarizeHarvestQuantities(rawHarvestQuantityEntries);
  const totalYieldText =
    yieldSummary.hasKgUnits || yieldSummary.otherUnits.length > 0
      ? formatHarvestQuantitySummary(yieldSummary)
      : 'Chưa có sản lượng';

  // 6. Tính toán Cơ cấu Chi phí từ danh sách chi phí đã lọc
  const categoryMap = {};
  filteredExpenses.forEach((exp) => {
    const rawCat = exp.category || 'other';
    const amt = parseMoneyToNumber(exp.amount);
    categoryMap[rawCat] = (categoryMap[rawCat] || 0) + amt;
  });

  let expenseCategories = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .map(([rawCat, amt], idx) => {
      const categoryName = EXPENSE_CATEGORY_NAMES[rawCat] || rawCat;
      const percentage =
        totalExpenses > 0
          ? Number(((amt / totalExpenses) * 100).toFixed(2))
          : 0;

      return {
        stt: idx + 1,
        rawCategory: rawCat,
        category: categoryName,
        amount: amt,
        amountFormatted: formatMoneyVND(amt),
        percentage,
        percentageFormatted: `${percentage}%`,
        note: `Chiếm ${percentage}% tổng chi phí`
      };
    });

  if (expenseCategories.length === 0 && rawReportData?.expenseCategories?.length > 0 && !isCustomFiltered) {
    expenseCategories = rawReportData.expenseCategories.map((cat, idx) => {
      const rawCategory = cat._id || cat.category || 'other';
      const categoryName = EXPENSE_CATEGORY_NAMES[rawCategory] || rawCategory;
      const amount = parseMoneyToNumber(cat.amount || cat.total);
      const percentage =
        cat.percentage !== undefined
          ? Number(cat.percentage)
          : totalExpenses > 0
          ? Number(((amount / totalExpenses) * 100).toFixed(2))
          : 0;

      return {
        stt: idx + 1,
        rawCategory,
        category: categoryName,
        amount,
        amountFormatted: formatMoneyVND(amount),
        percentage,
        percentageFormatted: `${percentage}%`,
        note: `Chiếm ${percentage}% tổng chi phí`
      };
    });
  }

  // 7. Nhận xét & Khuyến nghị tự động
  let executiveSummaryText;
  let executiveRecommendationText;

  const areaContextText = isFilteringSingleArea && targetArea
    ? ` tại khu vực "${targetArea.name}"`
    : '';

  if (status === 'PROFITABLE') {
    executiveSummaryText = `Hoạt động canh tác${areaContextText} đạt hiệu quả kinh tế tích cực với tổng lợi nhuận ${formatMoneyVND(
      netProfit
    )} (tỷ suất lợi nhuận đạt ${profitMargin}%). Doanh thu từ các đợt thu hoạch bù đắp và vượt trên tổng chi phí đầu tư.`;
    executiveRecommendationText = `Duy trì quy trình quản lý vật tư và kiểm soát chi phí hiện tại. Có thể cân nhắc tái đầu tư một phần lợi nhuận để cải tiến kỹ thuật canh tác cho các vụ tiếp theo.`;
  } else if (status === 'LOSS') {
    executiveSummaryText = `CẢNH BÁO TÀI CHÍNH: Chi phí canh tác${areaContextText} (${formatMoneyVND(
      totalExpenses
    )}) đang vượt doanh thu ghi nhận (${formatMoneyVND(
      totalRevenue
    )}), dẫn đến mức thâm hụt ${formatMoneyVND(
      Math.abs(netProfit)
    )}. Cần rà soát ngay các khoản chi phát sinh cao.`;
    executiveRecommendationText = `Đánh giá lại cơ cấu chi phí (nhất là phân bón, thuốc BVTV, nhân công). Tối ưu hóa giá bán và tìm kiếm kênh tiêu thụ ổn định hơn.`;
  } else if (status === 'BREAK_EVEN') {
    executiveSummaryText = `Hoạt động canh tác${areaContextText} đang ở mức hòa vốn. Doanh thu vừa đủ bù đắp các chi phí đầu tư sản xuất đã ghi nhận.`;
    executiveRecommendationText = `Tập trung nâng cao năng suất thu hoạch và tiết giảm chi phí không thiết yếu để tạo biên lợi nhuận ròng dương.`;
  } else {
    executiveSummaryText = `Chưa có đủ số liệu giao dịch thu/chi${areaContextText} trong kỳ báo cáo này để hệ thống tính toán hiệu quả tài chính.`;
    executiveRecommendationText = `Vui lòng cập nhật bổ sung nhật ký chi tiêu và các đợt thu hoạch nông sản để hệ thống tổng hợp báo cáo chính xác.`;
  }

  // 8. Chuẩn hóa Danh sách Khu canh tác
  const normalizedAreas = filteredAreas.map((area, idx) => {
    const rawCrop = area.cropType || area.currentCrop || 'other';
    const cropName = CROP_TYPE_NAMES[rawCrop] || rawCrop;
    const rawStage = area.currentStage || 'growing';
    const stageName = STAGE_NAMES[rawStage] || rawStage;
    const areaSize = Number(area.areaSize) || 0;
    const areaUnit = area.areaUnit || 'ha';
    const areaSizeM2 =
      area.areaSizeM2 || (areaUnit === 'ha' ? areaSize * 10000 : areaSize);

    return {
      stt: idx + 1,
      id: area.id || area._id || `AREA-${idx + 1}`,
      name: area.name || `Khu canh tác ${idx + 1}`,
      cropType: cropName,
      rawCropType: rawCrop,
      areaSize,
      areaUnit,
      areaFormatted:
        areaSize > 0 ? `${areaSize.toLocaleString('vi-VN')} ${areaUnit}` : '-',
      areaSizeM2,
      areaSizeM2Formatted: `${areaSizeM2.toLocaleString('vi-VN')} m²`,
      plantCount: area.plantCount
        ? Number(area.plantCount).toLocaleString('vi-VN')
        : '-',
      location:
        area.location?.address ||
        (typeof area.location === 'string' ? area.location : '-'),
      currentStage: stageName,
      farmingMethod: area.farmingMethod || 'Truyền thống',
      status: area.status === 'archived' ? 'Đã đóng' : 'Đang canh tác',
      rawStatus: area.status || 'active'
    };
  });

  // 9. Chuẩn hóa Danh sách Chi phí
  const normalizedExpenses = filteredExpenses.map((exp, idx) => {
    const rawCategory = exp.category || 'other';
    const categoryName = EXPENSE_CATEGORY_NAMES[rawCategory] || rawCategory;
    const amount = parseMoneyToNumber(exp.amount);
    const areaName =
      exp.cultivationArea?.name ||
      (typeof exp.cultivationArea === 'string'
        ? rawAreas.find((a) => (a.id || a._id) === exp.cultivationArea)?.name
        : null) ||
      exp.areaName ||
      (targetArea ? targetArea.name : '-');

    return {
      stt: idx + 1,
      id: exp.id || exp._id || `EXP-${idx + 1}`,
      date: exp.expenseDate,
      dateFormatted: formatDateVN(exp.expenseDate),
      title: exp.title || 'Chi phí canh tác',
      category: categoryName,
      rawCategory,
      areaName,
      amount,
      amountFormatted: formatMoneyVND(amount),
      paymentStatus:
        exp.paymentStatus === 'pending' ? 'Chờ thanh toán' : 'Đã thanh toán',
      paymentMethod: PAYMENT_METHOD_NAMES[exp.paymentMethod] || 'Tiền mặt',
      supplier: exp.supplier || '-',
      note: exp.note || ''
    };
  });

  // 10. Chuẩn hóa Danh sách Thu hoạch
  const normalizedHarvests = filteredHarvests.map((har, idx) => {
    const quantity = Number(har.quantity) || 0;
    const rawUnit = har.unit || 'kg';
    const unitName = UNIT_NAMES[rawUnit] || rawUnit;
    const unitPrice = parseMoneyToNumber(har.unitPrice);
    const rev =
      har.totalRevenue !== undefined && har.totalRevenue !== null
        ? parseMoneyToNumber(har.totalRevenue)
        : quantity * unitPrice;

    // For display, unitPrice might be divided by factor if it's mass unit
    const factor = HARVEST_UNIT_KG_FACTORS[rawUnit];
    const displayUnitPrice = factor ? unitPrice / factor : unitPrice;
    const displayUnitPriceUnit = factor ? 'kg' : (UNIT_NAMES[rawUnit] || rawUnit);

    const areaName =
      har.cultivationArea?.name ||
      (typeof har.cultivationArea === 'string'
        ? rawAreas.find((a) => (a.id || a._id) === har.cultivationArea)?.name
        : null) ||
      har.areaName ||
      (targetArea ? targetArea.name : '-');

    return {
      stt: idx + 1,
      id: har.id || har._id || `HAR-${idx + 1}`,
      date: har.harvestDate,
      dateFormatted: formatDateVN(har.harvestDate),
      title: har.title || 'Thu hoạch nông sản',
      areaName,
      quantity,
      unit: unitName,
      unitCode: rawUnit,
      quantityFormatted: `${quantity.toLocaleString('vi-VN')} ${unitName}`,
      unitPrice: unitPrice,
      unitPriceFormatted: `${formatMoneyVND(displayUnitPrice)}/${displayUnitPriceUnit}`,
      totalRevenue: rev,
      totalRevenueFormatted: formatMoneyVND(rev),
      quality: QUALITY_NAMES[har.quality] || har.quality || 'Chưa phân loại',
      buyer: har.buyer || '-',
      paymentStatus:
        har.paymentStatus === 'pending' ? 'Chờ thanh toán' : 'Đã thanh toán',
      note: har.note || ''
    };
  });

  // 11. Metadata
  const today = new Date();
  const reportCode = `REP-${today.getFullYear()}${(today.getMonth() + 1)
    .toString()
    .padStart(2, '0')}${today.getDate().toString().padStart(2, '0')}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;

  let userName = 'Chủ hộ / Quản lý nông trại';
  try {
    const userStr = localStorage.getItem('nong_tro_ai_user') || localStorage.getItem('user');
    if (userStr) {
      const u = JSON.parse(userStr);
      const displayName = (u?.fullName || u?.name || '').trim();
      if (displayName) userName = displayName;
    }
  } catch {
    // Ignore storage parse error
  }

  const cultivationAreaDisplayName = isFilteringSingleArea
    ? targetArea?.name || filters.area || 'Khu canh tác đã chọn'
    : 'Tất cả khu canh tác';

  let periodDisplay = filters.period || 'Tất cả khoảng thời gian';
  if (filters.dateFrom && filters.dateTo) {
    periodDisplay = `Từ ${formatDateVN(filters.dateFrom)} đến ${formatDateVN(filters.dateTo)}`;
  } else if (filters.dateFrom) {
    periodDisplay = `Từ ngày ${formatDateVN(filters.dateFrom)}`;
  } else if (filters.dateTo) {
    periodDisplay = `Đến ngày ${formatDateVN(filters.dateTo)}`;
  } else if (filters.period === 'this_month') {
    periodDisplay = 'Tháng này';
  } else if (filters.period === 'last_month') {
    periodDisplay = 'Tháng trước';
  } else if (filters.period === 'this_year') {
    periodDisplay = 'Năm nay';
  } else if (filters.period === 'all') {
    periodDisplay = 'Tất cả khoảng thời gian';
  }

  return {
    metadata: {
      reportCode,
      exportDate: formatDateTimeVN(today),
      period: periodDisplay,
      cultivationAreaName: cultivationAreaDisplayName,
      cultivationAreaId: selectedAreaId || 'all',
      userName,
      userRole: 'Chủ hộ / Quản lý nông trại'
    },
    summary: {
      totalRevenue,
      totalRevenueFormatted: formatMoneyVND(totalRevenue),
      totalExpenses,
      totalExpensesFormatted: formatMoneyVND(totalExpenses),
      netProfit,
      netProfitFormatted: formatMoneyVND(netProfit),
      profitMargin,
      profitMarginFormatted: `${profitMargin}%`,
      roi,
      roiFormatted: `${roi}%`,
      totalYieldText,
      harvestCount,
      expenseCount,
      status
    },
    assessment: {
      summary: executiveSummaryText,
      recommendation: executiveRecommendationText
    },
    harvestQuantities,
    expenseCategories,
    areas: normalizedAreas,
    expenses: normalizedExpenses,
    harvests: normalizedHarvests
  };
};
