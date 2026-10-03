/** VND input accepts whole digits or complete Vietnamese thousands groups. */
export function parseMoneyInput(value, { allowEmpty = false, allowZero = false, label = 'Số tiền' } = {}) {
  const text = String(value ?? '');
  if (text === '') {
    return allowEmpty
      ? { digits: '', value: 0, error: null }
      : { error: `Vui lòng nhập ${label.toLowerCase()}.` };
  }

  const plain = /^\d+$/.test(text);
  const grouped = /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(text);
  if (!plain && !grouped) {
    return { error: `${label} phải là số nguyên VND không âm, ví dụ 1000 hoặc 1.000; không nhập số thập phân.` };
  }

  // Remove separators only after validating every thousands group.
  const digits = grouped ? text.replace(/\./g, '') : text;
  const amount = Number(digits);
  if (!Number.isSafeInteger(amount)) {
    return { error: `${label} không được vượt quá 9.007.199.254.740.991 VND.` };
  }
  if (!allowZero && amount === 0) {
    return { error: `${label} phải lớn hơn 0.` };
  }
  return { digits, value: amount, error: null };
}

export function formatMoneyDigits(digits) {
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
