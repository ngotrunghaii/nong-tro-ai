import apiClient from './apiClient';

const postGoogle = async (path, body) => {
  try {
    const response = await apiClient.post(path, body, { skipAuthRedirect: true });
    return response.data;
  } catch (error) {
    throw new Error(error.response
      ? error.response.data?.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.'
      : 'Không thể kết nối đến server.', { cause: error });
  }
};

export const authService = {
  register: async (userData) => {
    try {
      const response = await apiClient.post('/auth/register', userData);
      return response.data; // Includes success, message, data
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đăng ký tài khoản.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },
  
  login: async (credentials) => {
    try {
      // Invalid login credentials belong to the form, not session expiry handling.
      const response = await apiClient.post('/auth/login', credentials, { skipAuthRedirect: true });
      return response.data;
    } catch (error) {
      if (error.response) {
        const fallback = error.response.status === 401
          ? 'Email hoặc mật khẩu không đúng.'
          : error.response.status >= 500
            ? 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
            : 'Lỗi khi đăng nhập.';
        throw new Error(error.response.data?.message || fallback, { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },
  
  loginWithGoogle: (credential) => postGoogle('/auth/google', { credential }),
  linkGoogle: (credential, password) => postGoogle('/auth/google/link', { credential, password }),

  forgotPasswordPhone: async (phone) => {
    try {
      const response = await apiClient.post('/auth/forgot-password-phone', { phone });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi gửi mã OTP.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  resetPasswordPhone: async ({ phone, otp, password }) => {
    try {
      const response = await apiClient.post('/auth/reset-password-phone', { phone, otp, password });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đặt lại mật khẩu.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  }
};
