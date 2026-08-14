import React, { useState } from 'react';
import { numberToVietnameseWords } from '../../utils/formatUtils';

/**
 * MoneyInput — Focus/Blur formatting.
 *
 * - Khi đang gõ (focus): hiện số thuần "320000" (đã chứng minh không lỗi).
 * - Khi click ra ngoài (blur): ô input hiện "320.000".
 * - Click lại vào: ô input về "320000" để sửa dễ.
 * - Preview bên dưới luôn hiện chữ đọc tiền.
 */

function formatVN(digits) {
  if (!digits) return '';
  const cleaned = digits.replace(/^0+/, '');
  if (!cleaned) return '0';
  return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function MoneyInput({
  id,
  value = '',
  onValueChange,
  onUserType,
  disabled,
  placeholder = '320000',
  className,
  error,
  hidePreview = false,
}) {
  const [focused, setFocused] = useState(false);
  const rawDigits = String(value || '').replace(/\D/g, '');

  const handleChange = (e) => {
    const inputVal = e.target.value;
    // Only allow digits
    if (inputVal !== '' && !/^\d+$/.test(inputVal)) {
      const stripped = inputVal.replace(/\D/g, '');
      if (onUserType) onUserType();
      onValueChange(stripped);
      return;
    }
    if (onUserType) onUserType();
    onValueChange(inputVal);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    if (onUserType) onUserType();
    const text = (e.clipboardData || window.clipboardData).getData('text') || '';
    const digits = text.replace(/\D/g, '');
    if (digits) onValueChange(digits);
  };

  // Khi focus: hiện raw digits (đã chứng minh đúng 100%)
  // Khi blur: hiện formatted "320.000"
  const displayValue = focused ? rawDigits : formatVN(rawDigits);

  return (
    <div>
      <input
        type="text"
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPaste={handlePaste}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
      />
      {!hidePreview && rawDigits !== '' && !error && (
        <p className="text-xs text-slate-500 mt-1.5">
          <span className="italic">{numberToVietnameseWords(rawDigits)}</span>
        </p>
      )}
    </div>
  );
}
