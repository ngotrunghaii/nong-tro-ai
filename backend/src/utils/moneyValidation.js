/** API money values are whole VND numbers (or unformatted digit strings). */
export function parseMoneyValue(value, { allowEmpty = false, allowZero = false, label = 'Số tiền' } = {}) {
  if (value === undefined || value === null || value === '') {
    return allowEmpty ? { value: 0 } : { error: `Vui lòng nhập ${label.toLowerCase()}.` };
  }
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) {
    return { error: `${label} phải là số nguyên VND không âm, không có ký tự phân cách.` };
  }
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) {
    return { error: `${label} phải là số nguyên VND không vượt quá 9.007.199.254.740.991.` };
  }
  if (amount < 0 || (!allowZero && amount === 0)) {
    return { error: allowZero ? `${label} không được âm.` : `${label} phải lớn hơn 0.` };
  }
  return { value: amount };
}
