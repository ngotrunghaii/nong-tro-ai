import apiClient from './apiClient';

export const reportService = {
  getReportSummary: async (filters) => {
    const response = await apiClient.get('/reports/summary', { params: filters });
    return response.data?.data || response.data;
  },
  getReportDetails: async (filters) => {
    const response = await apiClient.get('/reports/details', { params: filters });
    return response.data?.data || response.data;
  }
};
