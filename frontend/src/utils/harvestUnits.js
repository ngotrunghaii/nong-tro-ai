/**
 * Tiện ích đơn vị sản lượng thu hoạch.
 *
 * Quy ước dữ liệu (giữ nguyên như backend đang lưu):
 * - `unitPrice` là giá cho MỘT đơn vị đã chọn (đ/kg, đ/tấn, đ/bao...).
 * - `totalRevenue = quantity × unitPrice`.
 * - Bản ghi cũ không có `unit` được hiểu là kg (default của schema).
 */

export const HARVEST_UNIT_LABELS = {
  kg: 'kg',
  quintal: 'tạ',
  ton: 'tấn',
  bag: 'bao',
  piece: 'trái',
  other: 'đơn vị khác',
};

/** Chỉ đơn vị khối lượng có hệ số cố định mới quy đổi được sang kg. */
export const HARVEST_UNIT_KG_FACTORS = {
  kg: 1,
  quintal: 100,
  ton: 1000,
};

const formatNumber = (value) =>
  (Number(value) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 3 });

export function getHarvestUnitLabel(unit) {
  const code = unit || 'kg';
  return HARVEST_UNIT_LABELS[code] || code;
}

/** Ví dụ: (2, 'ton') → "2 tấn" */
export function formatHarvestQuantity(quantity, unit) {
  return `${formatNumber(quantity)} ${getHarvestUnitLabel(unit)}`;
}

/** Ví dụ: (3000, 'ton') → "3 đ/kg" (nếu db lưu là 3000/ton) hoặc (3000000, 'ton') -> "3.000 đ/kg" */
export function formatHarvestUnitPrice(unitPrice, unit) {
  const factor = HARVEST_UNIT_KG_FACTORS[unit || 'kg'];
  if (factor) {
    const pricePerKg = (Number(unitPrice) || 0) / factor;
    return `${pricePerKg.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} đ/kg`;
  }
  return `${(Number(unitPrice) || 0).toLocaleString('vi-VN')} đ/${getHarvestUnitLabel(unit)}`;
}

/** Lấy nhãn hiển thị cho đơn giá theo đơn vị */
export function getDisplayUnitPriceLabel(unit) {
  const factor = HARVEST_UNIT_KG_FACTORS[unit || 'kg'];
  if (factor) {
    return 'đ/kg'; // Luôn dùng đ/kg cho khối lượng
  }
  return `đ/${getHarvestUnitLabel(unit)}`;
}

/** Giá quy đổi ra đ/kg; trả về null nếu đơn vị không có hệ số. */
export function getPricePerKg(unitPrice, unit) {
  const factor = HARVEST_UNIT_KG_FACTORS[unit || 'kg'];
  if (!factor) return null;
  return (Number(unitPrice) || 0) / factor;
}

/**
 * Tổng hợp sản lượng nhiều bản ghi:
 * - kg/tạ/tấn được quy đổi và cộng vào `totalKg`.
 * - bao/trái/khác được cộng riêng theo từng đơn vị, không quy đổi.
 */
export function summarizeHarvestQuantities(harvests = []) {
  let totalKg = 0;
  let hasKgUnits = false;
  const otherTotals = {};

  harvests.forEach((harvest) => {
    const unit = harvest?.unit || 'kg';
    const quantity = Number(harvest?.quantity) || 0;
    const factor = HARVEST_UNIT_KG_FACTORS[unit];
    if (factor) {
      totalKg += quantity * factor;
      hasKgUnits = true;
    } else {
      otherTotals[unit] = (otherTotals[unit] || 0) + quantity;
    }
  });

  // Always in the order of the unit list, whatever the order of the records.
  const order = Object.keys(HARVEST_UNIT_LABELS);
  const rank = unit => (order.includes(unit) ? order.indexOf(unit) : order.length);
  const otherUnits = Object.entries(otherTotals).map(([unit, quantity]) => ({ unit, quantity }))
    .sort((a, b) => rank(a.unit) - rank(b.unit) || a.unit.localeCompare(b.unit));
  return { totalKg, hasKgUnits, otherUnits };
}

/** Mass summaries remain in kg; units without a fixed conversion are shown separately. */
export function formatHarvestQuantitySummary(summary) {
  const parts = [];
  if (summary.hasKgUnits) {
    parts.push(formatHarvestQuantity(summary.totalKg, 'kg'));
  }
  summary.otherUnits.forEach((item) => parts.push(formatHarvestQuantity(item.quantity, item.unit)));
  return parts.length > 0 ? parts.join(' + ') : '0 kg';
}

export const LEDGER_ROUNDING_NOTE = 'Khối lượng quy đổi kg, hiển thị tối đa 3 chữ số thập phân; tiền làm tròn đến đồng. Tổng tính trước khi làm tròn.';
export const formatLedgerMoney = value => (Number(value) || 0).toLocaleString('vi-VN', {maximumFractionDigits: 0}) + ' đ';
