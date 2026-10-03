/** API quantity accepts numbers or unformatted decimal strings, using a dot. */
export function parseHarvestQuantityValue(value) {
  if (typeof value !== 'number' && (
    typeof value !== 'string' || value.trim() !== value || !/^\d+(?:\.\d+)?$/.test(value)
  )) {
    return { error: 'Sản lượng phải là số hoặc chuỗi số thập phân hợp lệ, ví dụ 2.5.' };
  }
  const quantity = Number(value);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { error: 'Sản lượng phải là số hữu hạn lớn hơn 0.' };
  }
  return { value: quantity };
}

export function calculateHarvestRevenue(quantity, unitPrice) {
  const revenue = quantity * unitPrice;
  if (
    !Number.isFinite(revenue) ||
    revenue < 0 ||
    revenue > Number.MAX_SAFE_INTEGER ||
    (unitPrice > 0 && quantity > Number.MAX_SAFE_INTEGER / unitPrice)
  ) {
    return { error: 'Doanh thu phải là số hữu hạn không vượt quá 9.007.199.254.740.991 VND.' };
  }
  return { value: revenue };
}
