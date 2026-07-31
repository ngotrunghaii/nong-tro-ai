import apiClient from './apiClient';

export const authService = {
  register: async (userData) => {
    try {
      const response = await apiClient.post('/auth/register', userData);
      return response.data; // Includes success, message, data
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đăng ký tài khoản.');
      }
      throw new Error('Không thể kết nối đến server.');
    }
  },
  
  login: async (credentials) => {
    try {
      const response = await apiClient.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đăng nhập.');
      }
      throw new Error('Không thể kết nối đến server.');
    }
  },
  
  forgotPasswordPhone: async (phone) => {
    try {
      const response = await apiClient.post('/auth/forgot-password-phone', { phone });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi gửi mã OTP.');
      }
      throw new Error('Không thể kết nối đến server.');
    }
  },

  resetPasswordPhone: async ({ phone, otp, password }) => {
    try {
      const response = await apiClient.post('/auth/reset-password-phone', { phone, otp, password });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi đặt lại mật khẩu.');
      }
      throw new Error('Không thể kết nối đến server.');
    }
  }
};
