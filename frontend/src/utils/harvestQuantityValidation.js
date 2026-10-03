/** Quantity accepts one decimal comma or dot, without thousands separators. */
export function parseHarvestQuantity(value) {
  const text = String(value ?? '');
  if (text === '') return { error: 'Vui lòng nhập sản lượng.' };
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) {
    return { error: 'Sản lượng phải là số dương, ví dụ 2,5 hoặc 2.5; không dùng dấu phân cách hàng nghìn.' };
  }

  // Convert only a validated decimal separator; never remove it.
  const quantity = Number(text.replace(',', '.'));
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { error: 'Sản lượng phải là số hữu hạn lớn hơn 0.' };
  }
  return { value: quantity, error: null };
}
