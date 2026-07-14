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

export const getWeatherByArea = async (areaId) => {
  try {
    const response = await apiClient.get(`/weather/area/${areaId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching weather by area:', error);
    throw error;
  }
};
