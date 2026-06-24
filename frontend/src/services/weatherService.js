import apiClient from './apiClient';

export const getWeatherOverview = async (params = {}) => {
  try {
    const response = await apiClient.get('/weather/overview', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching weather overview:', error);
    throw error;
  }
};
