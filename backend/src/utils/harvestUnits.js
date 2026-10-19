/**
 * Hệ số quy đổi sản lượng thu hoạch về kg.
 * Chỉ các đơn vị khối lượng có hệ số cố định mới được quy đổi.
 * bag (bao), piece (trái/cái), other (khác) KHÔNG có hệ số nên không cộng vào tổng kg.
 */
export const HARVEST_UNIT_KG_FACTORS = {
  kg: 1,
  quintal: 100,
  ton: 1000,
};

/** Nhãn tiếng Việt của đơn vị thu hoạch (dùng cho mô tả hiển thị). */
export const HARVEST_UNIT_LABELS = {
  kg: 'kg',
  quintal: 'tạ',
  ton: 'tấn',
  bag: 'bao',
  piece: 'trái',
  other: 'đơn vị khác',
};

export function getHarvestUnitLabel(unit) {
  const code = unit || 'kg';
  return HARVEST_UNIT_LABELS[code] || code;
}

/**
 * Biểu thức MongoDB aggregation trả về sản lượng đã quy đổi sang kg của một bản ghi.
 * Bản ghi cũ không có unit được hiểu là kg (đúng với default của schema).
 * Đơn vị không có hệ số trả về 0 để không bị cộng nhầm như kg.
 */
export function buildQuantityInKgExpression() {
  return {
    $switch: {
      branches: [
        {
          case: { $eq: [{ $ifNull: ['$unit', 'kg'] }, 'kg'] },
          then: '$quantity',
        },
        {
          case: { $eq: ['$unit', 'quintal'] },
          then: { $multiply: ['$quantity', HARVEST_UNIT_KG_FACTORS.quintal] },
        },
        {
          case: { $eq: ['$unit', 'ton'] },
          then: { $multiply: ['$quantity', HARVEST_UNIT_KG_FACTORS.ton] },
        },
      ],
      default: 0,
    },
  };
}
