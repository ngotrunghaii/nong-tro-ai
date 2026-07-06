import apiClient from './apiClient';

/**
 * Tạo mới chẩn đoán AI Vision.
 * @param {FormData} formData - multipart/form-data gồm image, cropType, cultivationAreaId, symptomDescription
 */
export const createAiDiagnosis = async (formData) => {
  const response = await apiClient.post('/ai-diagnosis', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000, // Tăng timeout cho AI Diagnosis để chờ Gemini xử lý (Backend timeout là 15s + upload ảnh)
  });
  return response.data;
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
  const response = await apiClient.delete(`/ai-diagnosis/${id}`);
  return response.data;
};

/**
 * Kiểm tra trạng thái khả dụng của AI Vision.
 */
export const checkAiHealth = async () => {
  const response = await apiClient.get('/ai-diagnosis/health');
  return response.data;
};
