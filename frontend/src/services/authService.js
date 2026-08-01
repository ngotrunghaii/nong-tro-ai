import apiClient from './apiClient';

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
      const response = await apiClient.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đăng nhập.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },
  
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
