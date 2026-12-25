export const AREA_SIZE_TOO_LARGE = 'Diện tích quá lớn, hệ thống không thể tính chính xác. Vui lòng kiểm tra lại số và đơn vị.';

// Sizes are also stored in m² for the totals: beyond this the number is no longer exact.
export const isAreaSizeTooLarge = (areaSize, unit) =>
  Number(areaSize) * (unit === 'm2' ? 1 : 10000) > Number.MAX_SAFE_INTEGER;
