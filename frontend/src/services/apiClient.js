import { AUTH_ERROR_CODES } from '../utils/authErrorCodes';
import axios from 'axios';
import { authStorage } from '../utils/authStorage';

const sessionInvalidationListeners = new Set();
export const subscribeSessionInvalidation = (listener) => {
  sessionInvalidationListeners.add(listener);
  return () => sessionInvalidationListeners.delete(listener);
};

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
    config.sessionToken = token;
    config.sessionRevision = authStorage.getRevision();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Notify Context; stale requests cannot invalidate a newer session.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const code = error.response?.data?.code;
    const config = error.config;
    // The change-password credential error is not a session failure.
    const wrongCurrentPassword = error.response?.status === 401 &&
      code === AUTH_ERROR_CODES.CURRENT_PASSWORD_INVALID &&
      config?.url?.split('?')[0]?.endsWith('/auth/change-password');
    const invalidSession = (error.response?.status === 401 && !wrongCurrentPassword) ||
      code === AUTH_ERROR_CODES.ACCOUNT_LOCKED;
    if (invalidSession && !config?.skipAuthRedirect && config?.sessionToken &&
        config.sessionToken === authStorage.getToken() &&
        config.sessionRevision === authStorage.getRevision()) {
      for (const listener of sessionInvalidationListeners) listener(code === AUTH_ERROR_CODES.ACCOUNT_LOCKED ? code : AUTH_ERROR_CODES.SESSION_INVALID);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
