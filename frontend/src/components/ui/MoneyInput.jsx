import React, { useState } from 'react';
import { numberToVietnameseWords } from '../../utils/formatUtils';
import { formatMoneyDigits, parseMoneyInput } from '../../utils/moneyInputValidation';

/**
 * MoneyInput — Focus/Blur formatting.
 *
 * - Khi đang gõ: giữ nguyên chuỗi nhập, kể cả định dạng sai.
 * - Khi click ra ngoài (blur): ô input hiện "320.000".
 * - Click lại vào: ô input về "320000" để sửa dễ.
 * - Chỉ định dạng và đọc tiền khi chuỗi nhập hợp lệ.
 */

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
  allowEmpty = false,
  allowZero = false,
  label = 'Số tiền',
}) {
  const [focused, setFocused] = useState(false);
  const rawValue = String(value ?? '');
  const parsed = parseMoneyInput(rawValue, { allowEmpty, allowZero, label });
  const fieldError = (rawValue !== '' && parsed.error) || error;
  const errorId = `${id}-error`;

  const handleChange = (e) => {
    if (onUserType) onUserType();
    onValueChange(e.target.value);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    if (onUserType) onUserType();
    const text = (e.clipboardData || window.clipboardData).getData('text') || '';
    const input = e.currentTarget;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const next = input.value.slice(0, start) + text + input.value.slice(end);
    onValueChange(next);
    // Preserve insertion/replacement position instead of replacing the whole field.
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const handleFocus = () => {
    setFocused(true);
    // Normalize existing grouped values once, preserving new input while typing.
    if (!parsed.error && rawValue !== '' && rawValue !== parsed.digits) {
      onValueChange(parsed.digits);
    }
  };

  const displayValue = focused || parsed.error || rawValue === ''
    ? rawValue
    : formatMoneyDigits(parsed.digits);

  return (
    <div>
      <input
        type="text"
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={() => setFocused(false)}
        onPaste={handlePaste}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
        aria-invalid={Boolean(fieldError)}
        aria-describedby={fieldError ? errorId : undefined}
      />
      {fieldError && <p id={errorId} role="alert" className="text-xs text-red-500 mt-1 font-medium">{fieldError}</p>}
      {!hidePreview && rawValue !== '' && !parsed.error && !fieldError && (
        <p className="text-xs text-slate-500 mt-1.5">
          <span className="italic">{numberToVietnameseWords(parsed.digits)}</span>
        </p>
      )}
    </div>
  );
}
