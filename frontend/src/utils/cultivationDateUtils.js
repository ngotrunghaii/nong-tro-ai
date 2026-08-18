import { useState, useEffect } from 'react';

/**
 * Múi giờ chuẩn của Việt Nam
 */
const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Singleton Date Broadcaster
 * Quản lý thời gian dùng chung toàn ứng dụng:
 * - Không tạo interval riêng cho từng card
 * - Tự động hẹn giờ đúng mốc nửa đêm (00:00:01)
 * - Tự động cập nhật khi mở lại tab/điện thoại (visibilitychange & focus)
 */
const dateListeners = new Set();
let sharedCurrentDate = new Date();
let midnightTimeoutId = null;

function scheduleNextMidnightCheck() {
  if (typeof window === 'undefined') return;
  if (midnightTimeoutId) {
    clearTimeout(midnightTimeoutId);
  }

  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  const msToMidnight = Math.max(tomorrow.getTime() - now.getTime(), 1000);

  midnightTimeoutId = setTimeout(() => {
    sharedCurrentDate = new Date();
    dateListeners.forEach((listener) => listener(sharedCurrentDate));
    scheduleNextMidnightCheck();
  }, msToMidnight);
}

function handleDateRefreshOnFocus() {
  const now = new Date();
  if (now.getDate() !== sharedCurrentDate.getDate() || now.getMonth() !== sharedCurrentDate.getMonth() || now.getFullYear() !== sharedCurrentDate.getFullYear()) {
    sharedCurrentDate = now;
    dateListeners.forEach((listener) => listener(sharedCurrentDate));
    scheduleNextMidnightCheck();
  }
}

if (typeof window !== 'undefined') {
  scheduleNextMidnightCheck();
  window.addEventListener('visibilitychange', handleDateRefreshOnFocus);
  window.addEventListener('focus', handleDateRefreshOnFocus);
}

/**
 * Trích xuất an toàn các phần { year, month, day } theo lịch Việt Nam (Asia/Ho_Chi_Minh).
 * @param {string|Date|null|undefined} dateInput 
 * @returns {{ year: number, month: number, day: number } | null}
 */
export function parseToVNDateParts(dateInput) {
  if (!dateInput) return null;

  // Trường hợp chuỗi YYYY-MM-DD đơn giản không có thời gian
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split('-').map(Number);
      if (isNaN(y) || isNaN(m) || isNaN(d) || y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
        return null;
      }
      return { year: y, month: m, day: d };
    }
  }

  const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(dateObj.getTime())) {
    return null;
  }

  // Kiểm tra năm UTC cơ bản để loại trừ năm bất thường như 60720
  const rawYear = dateObj.getUTCFullYear();
  if (rawYear < 1900 || rawYear > 2100) {
    return null;
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: VIETNAM_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    const formatted = formatter.format(dateObj); // Định dạng ra YYYY-MM-DD
    const [y, m, d] = formatted.split('-').map(Number);

    if (isNaN(y) || isNaN(m) || isNaN(d) || y < 1900 || y > 2100) {
      return null;
    }

    return { year: y, month: m, day: d };
  } catch (error) {
    console.error('Error formatting date in VN timezone:', error);
    return null;
  }
}

/**
 * Tính số ngày đã trồng an toàn từ ngày bắt đầu so với ngày tham chiếu (mặc định là ngày hiện tại).
 * 
 * Công thức: Số ngày đã trồng = Ngày hiện tại - Ngày bắt đầu
 * Chỉ so sánh phần ngày, tháng, năm; loại bỏ giờ, phút, giây để tránh sai lệch múi giờ.
 *
 * @param {string|Date|null|undefined} startDateInput - Ngày bắt đầu vụ (ISO string hoặc Date)
 * @param {string|Date|null|undefined} [referenceDateInput=new Date()] - Ngày mốc so sánh (mặc định là thời điểm hiện tại)
 * @returns {{
 *   type: 'planted' | 'future' | 'invalid',
 *   days: number | null,
 *   text: string,
 *   shortText: string,
 *   label: string,
 *   diffDays?: number,
 *   error?: string
 * } | null}
 */
export function calculatePlantedDays(startDateInput, referenceDateInput = sharedCurrentDate) {
  if (startDateInput === null || startDateInput === undefined || startDateInput === '') {
    return null;
  }

  const startParts = parseToVNDateParts(startDateInput);
  const refParts = parseToVNDateParts(referenceDateInput);

  if (!startParts || !refParts) {
    return {
      type: 'invalid',
      days: null,
      text: 'Ngày bắt đầu không hợp lệ',
      shortText: 'Không hợp lệ',
      label: 'Ngày bắt đầu',
      error: 'invalid_date',
    };
  }

  // Sử dụng UTC timestamps tại 00:00:00 của từng ngày lịch để tính chênh lệch ngày chính xác tuyệt đối
  const startUtc = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
  const refUtc = Date.UTC(refParts.year, refParts.month - 1, refParts.day);

  const diffDays = Math.round((refUtc - startUtc) / (1000 * 60 * 60 * 24));

  if (diffDays >= 0) {
    return {
      type: 'planted',
      days: diffDays,
      text: `Đã trồng: ${diffDays} ngày`,
      shortText: `${diffDays} ngày`,
      label: 'Số ngày đã trồng',
      diffDays,
    };
  } else {
    const remainingDays = Math.abs(diffDays);
    return {
      type: 'future',
      days: remainingDays,
      text: `Còn ${remainingDays} ngày bắt đầu`,
      shortText: `Còn ${remainingDays} ngày`,
      label: 'Thời gian bắt đầu',
      diffDays,
    };
  }
}

/**
 * Custom hook tính toán số ngày đã trồng sử dụng singleton date listener.
 * Hiệu năng tối ưu, không tạo interval polling lặp lại trên từng card.
 * 
 * @param {string|Date|null|undefined} startDateInput
 * @returns {ReturnType<typeof calculatePlantedDays>}
 */
export function usePlantedDays(startDateInput) {
  const [currentDate, setCurrentDate] = useState(() => sharedCurrentDate);

  useEffect(() => {
    dateListeners.add(setCurrentDate);
    return () => {
      dateListeners.delete(setCurrentDate);
    };
  }, []);

  return calculatePlantedDays(startDateInput, currentDate);
}
