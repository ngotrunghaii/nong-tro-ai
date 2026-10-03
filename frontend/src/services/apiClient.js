import axios from 'axios';
import { authStorage } from '../utils/authStorage';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!configuredBaseUrl && import.meta.env.PROD) {
  throw new Error("Thiếu cấu hình VITE_API_BASE_URL cho môi trường production");
}

const baseURL = configuredBaseUrl || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Thêm token vào mỗi request nếu có
apiClient.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Bắt lỗi 401 (Hết hạn hoặc token không hợp lệ)
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401 && !error.config?.skipAuthRedirect) {
      // Token không hợp lệ -> xóa local storage và quay về login
      authStorage.clearAll();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
