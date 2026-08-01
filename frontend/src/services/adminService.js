import apiClient from './apiClient';

export const adminService = {
  getDashboardStats: async () => {
    try {
      const response = await apiClient.get('/admin/dashboard');
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải dữ liệu quản trị.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getUsers: async (params) => {
    try {
      const response = await apiClient.get('/admin/users', { params });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải danh sách người dùng.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getUserDetails: async (id) => {
    try {
      const response = await apiClient.get(`/admin/users/${id}`);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải chi tiết người dùng.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  updateUserStatus: async (id, isActive) => {
    try {
      const response = await apiClient.patch(`/admin/users/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi cập nhật trạng thái người dùng.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getCultivationAreas: async (params) => {
    try {
      const response = await apiClient.get('/admin/cultivation-areas', { params });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải danh sách khu canh tác.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getCultivationAreaDetails: async (id) => {
    try {
      const response = await apiClient.get(`/admin/cultivation-areas/${id}`);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải chi tiết khu canh tác.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getActivities: async (params) => {
    try {
      const response = await apiClient.get('/admin/activities', { params });
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải danh sách hoạt động.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  getActivityDetails: async (id) => {
    try {
      const response = await apiClient.get(`/admin/activities/${id}`);
      return response.data;
    } catch (error) {
      if (error.response && error.response.data) {
        throw new Error(error.response.data.message || 'Lỗi khi tải chi tiết hoạt động.', { cause: error });
      }
      throw new Error('Không thể kết nối đến server.', { cause: error });
    }
  },

  updateActivityLog: async (id, data) => {
    const response = await apiClient.patch(`/admin/activities/${id}`, data);
    return response.data;
  },

  // Feedback
  getFeedbacks: async (params) => {
    const response = await apiClient.get('/admin/feedback', { params });
    return response.data;
  },

  getFeedbackById: async (id) => {
    const response = await apiClient.get(`/admin/feedback/${id}`);
    return response.data;
  },

  updateFeedbackStatus: async (id, data) => {
    const response = await apiClient.patch(`/admin/feedback/${id}`, data);
    return response.data;
  }
};
