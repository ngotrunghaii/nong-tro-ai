const INVALID_DATE = 'Ngày không hợp lệ. Vui lòng nhập dd/MM/yyyy, ví dụ 03/10/2026.';

export function daysInMonth(year, month) {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function validParts(year, month, day) {
  return year >= 1 && year <= 9999 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

export function toDateOnly(value) {
  if (!value) return '';
  const text = value instanceof Date ? value.toISOString() : String(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(text);
  return match && validParts(Number(match[1]), Number(match[2]), Number(match[3])) ? match[0].slice(0, 10) : '';
}

export function formatDateInput(value) {
  const iso = toDateOnly(value);
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : String(value ?? '');
}

export function parseDateInput(text, { required = false, min, max } = {}) {
  if (text === '') return { value: '', error: required ? 'Vui lòng nhập ngày theo dd/MM/yyyy.' : null };
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match || match[0] !== text || !validParts(Number(match[3]), Number(match[2]), Number(match[1]))) {
    return { error: INVALID_DATE };
  }
  const value = `${match[3]}-${match[2]}-${match[1]}`;
  if (min && value < min) return { error: `Ngày phải từ ${formatDateInput(min)} trở đi.` };
  if (max && value > max) return { error: `Ngày không được sau ${formatDateInput(max)}.` };
  return { value, error: null };
}

export function todayDateOnly() {
  const date = new Date();
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Used by forms with noValidate or filter buttons outside a form.
export function reportDateInputValidity(container) {
  for (const input of container?.querySelectorAll('input[data-date-input]') || []) {
    if (!input.reportValidity()) return false;
  }
  return true;
}
