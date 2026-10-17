import apiClient from './apiClient';

/**
 * Helper: retry một async function tối đa maxRetry lần
 * cho các lỗi có thể phục hồi (503, timeout, network error).
 *
 * @param {Function} fn       - Hàm async cần gọi
 * @param {number}   maxRetry - Số lần retry tối đa (mặc định 2)
 * @param {number}   delay    - Delay giữa các lần retry (ms, mặc định 2000)
 */
const withRetry = async (fn, maxRetry = 2, delay = 2000, options = {}) => {
  const assertCurrent = () => {
    if (options.signal?.aborted || options.isCurrent?.() === false) throw new DOMException('Superseded diagnosis request', 'AbortError');
  };
  let lastError;
  for (let attempt = 0; attempt <= maxRetry; attempt++) {
    assertCurrent();
    try {
      return await fn();
    } catch (err) {
      assertCurrent();
      lastError = err;
      const status = err?.response?.status;
      const isTimeout = err?.code === 'ECONNABORTED' || err?.message?.includes('timeout');
      const isRetryable = status === 503 || status === 429 || isTimeout;

      if (isRetryable && attempt < maxRetry) {
        const waitMs = (attempt + 1) * delay;
        console.warn(`[aiDiagnosisService] Retrying in ${waitMs}ms (attempt ${attempt + 1}/${maxRetry})...`);
        await new Promise((resolve, reject) => {
          const finish = () => { options.signal?.removeEventListener('abort', abort); resolve(); };
          const timer = setTimeout(finish, waitMs);
          const abort = () => { clearTimeout(timer); options.signal?.removeEventListener('abort', abort); reject(new DOMException('Superseded diagnosis request', 'AbortError')); };
          options.signal?.addEventListener('abort', abort, { once: true });
          if (options.signal?.aborted) abort();
        });
      } else {
        break;
      }
    }
  }
  throw lastError;
};

/**
 * Tạo mới chẩn đoán AI Vision.
 * Tự retry tối đa 2 lần cho lỗi 503 / timeout.
 *
 * @param {FormData} formData - multipart/form-data gồm image, cropType, cultivationAreaId, symptomDescription
 */
export const createAiDiagnosis = async (formData, options = {}) => {
  return withRetry(
    () =>
      apiClient.post('/ai-diagnosis', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 45000, // 45s — đủ cho Gemini xử lý + upload ảnh + 2 retry
      }),
    2,
    2000,
    options
  );
};

/**
 * Lấy danh sách lịch sử chẩn đoán của user hiện tại.
 * @param {Object} params - { page, limit }
 */
export const getAiDiagnoses = async (params = {}) => {
  const response = await apiClient.get('/ai-diagnosis', { params });
  return response.data;
};

/**
 * Lấy chi tiết một lần chẩn đoán.
 * @param {string} id
 */
export const getAiDiagnosisById = async (id) => {
  const response = await apiClient.get(`/ai-diagnosis/${id}`);
  return response.data;
};

/**
 * Xóa mềm một lần chẩn đoán.
 * @param {string} id
 */
export const deleteAiDiagnosis = async (id) => {
  const response = await apiClient.patch(`/ai-diagnosis/${id}/archive`);
  return response.data;
};

/**
 * Kiểm tra trạng thái khả dụng của AI Vision.
 */
export const checkAiHealth = async () => {
  const response = await apiClient.get('/ai-diagnosis/health');
  return response.data;
};
