import { useState, useRef, useCallback } from "react";

/**
 * Hook quan ly input tien te kieu Viet Nam.
 *
 * UX:
 *  - Dang focus : hien thi raw digits (230000) - user go thoai mai
 *  - onChange   : strip non-digits -> set rawValue; displayValue = raw digits
 *  - onBlur     : format display -> "230.000"
 *  - onFocus    : chuyen lai raw digits de user sua
 *
 * Returns:
 *  - displayValue   : string hien thi tren input
 *  - rawValue       : number | '' - dung de tinh toan va submit
 *  - formattedValue : "230.000 d" - hien thi ben duoi input
 *  - inputRef, handleChange, handleBlur, handleFocus, setValue
 */
export function useMoneyInput(initialValue = "") {
  // rawValue la number hoac ''
  const initNum =
    initialValue !== "" && !isNaN(Number(initialValue))
      ? Number(initialValue)
      : "";

  const [rawValue, setRawValue] = useState(initNum);
  // display = raw digits khi focus, formatted khi blur
  const [displayValue, setDisplayValue] = useState(
    initNum !== "" ? String(initNum) : ""
  );
  const isFocusedRef = useRef(false);
  const inputRef = useRef(null);

  /** Strip non-digits, tra ve number hoac '' */
  const parseDigits = (str) => {
    const digits = String(str).replace(/[^\d]/g, "");
    if (!digits) return "";
    return Number(digits);
  };

  /** Format so thanh chuoi VN: 230000 -> "230.000" */
  const formatVN = (num) => {
    if (num === "" || num === null || num === undefined || isNaN(Number(num)))
      return "";
    return Number(num).toLocaleString("vi-VN");
  };

  const handleChange = useCallback((e) => {
    const raw = parseDigits(e.target.value);
    setRawValue(raw);
    // Khi dang focus: hien raw digits de khong lam hong cursor
    setDisplayValue(raw !== "" ? String(raw) : "");
  }, []);

  const handleBlur = useCallback(() => {
    isFocusedRef.current = false;
    // Khi roi o: format dep
    setDisplayValue((prev) => {
      const raw = parseDigits(prev);
      return raw !== "" ? formatVN(raw) : "";
    });
  }, []);

  const handleFocus = useCallback(() => {
    isFocusedRef.current = true;
    // Khi focus lai: chuyen ve raw digits de user sua
    setDisplayValue(rawValue !== "" ? String(rawValue) : "");
  }, [rawValue]);

  /** Set gia tri tu ngoai (load edit data / restore draft) */
  const setValue = useCallback((num) => {
    const parsed =
      num !== "" && num !== null && num !== undefined && !isNaN(Number(num))
        ? Number(num)
        : "";
    setRawValue(parsed);
    // Neu dang ko focus, hien formatted
    if (!isFocusedRef.current) {
      setDisplayValue(parsed !== "" ? formatVN(parsed) : "");
    } else {
      setDisplayValue(parsed !== "" ? String(parsed) : "");
    }
  }, []);

  /** Chuoi hien thi ben duoi input: "230.000 d" */
  const formattedValue =
    rawValue !== "" && !isNaN(Number(rawValue))
      ? formatVN(rawValue) + " \u0111"
      : "";

  return {
    displayValue,
    rawValue,
    formattedValue,
    inputRef,
    handleChange,
    handleBlur,
    handleFocus,
    setValue,
  };
}
