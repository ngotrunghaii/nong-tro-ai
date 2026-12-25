import React, { useLayoutEffect, useRef, useState } from 'react';
import { numberToVietnameseWords } from '../../utils/formatUtils';
import { formatMoneyDigits, parseMoneyInput } from '../../utils/moneyInputValidation';

/**
 * MoneyInput — Focus/Blur formatting.
 *
 * - Khi đang gõ: giữ nguyên chuỗi nhập, kể cả định dạng sai.
 * - Khi click ra ngoài (blur): ô input hiện "320.000".
 * - Click lại vào: ô input về "320000" để sửa dễ.
 * - Tab/Shift+Tab vào: bôi đen toàn bộ để số gõ mới thay số cũ.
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
  const mouseFocusRef = useRef(false);
  const selectAllRef = useRef(null);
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

  const handleFocus = (e) => {
    const byMouse = mouseFocusRef.current;
    mouseFocusRef.current = false;
    if (focused) return; // Back from another window: value and selection are intact.
    if (!byMouse) selectAllRef.current = e.currentTarget;
    setFocused(true);
    // Normalize existing grouped values once, preserving new input while typing.
    if (!parsed.error && rawValue !== '' && rawValue !== parsed.digits) {
      onValueChange(parsed.digits);
    }
  };

  // Switching from "500.000" to "500000" makes the browser drop the selection of a
  // keyboard focus and put the caret at the end: typing would append to the old amount.
  useLayoutEffect(() => {
    selectAllRef.current?.select();
    selectAllRef.current = null;
  });

  // Fires right before a click or tap focuses the field; the caret then stays where it lands.
  const handleMouseDown = (e) => {
    mouseFocusRef.current = document.activeElement !== e.currentTarget;
  };

  const handleBlur = (e) => {
    // The browser window lost focus, not the field: keep the raw value and selection.
    if (document.activeElement === e.currentTarget) return;
    setFocused(false);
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
        onMouseDown={handleMouseDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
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
