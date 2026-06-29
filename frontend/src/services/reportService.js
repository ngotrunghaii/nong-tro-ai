import apiClient from './apiClient';

export const reportService = {
  getOverviewReport: async (filters) => {
    const response = await apiClient.get('/reports/overview', { params: filters });
    return response.data;
  }
};
