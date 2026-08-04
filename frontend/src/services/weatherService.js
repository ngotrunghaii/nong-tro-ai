import apiClient from './apiClient';

/**
 * Lấy dự báo thời tiết và khuyến cáo canh tác toàn diện
 * @param {Object} params - { lat, lng, q, location, province, district, cultivationAreaId }
 * @returns {Promise<Object>} Response data
 */
export const getWeatherForecast = async (params = {}) => {
  try {
    const response = await apiClient.get('/weather/forecast', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching weather forecast:', error);
    throw error;
  }
};

/**
 * Lấy danh sách địa phương phổ biến
 * @returns {Promise<Object>} Response data
 */
export const getPopularLocations = async () => {
  try {
    const response = await apiClient.get('/weather/popular-locations');
    return response.data;
  } catch (error) {
    console.error('Error fetching popular locations:', error);
    throw error;
  }
};

/**
 * Tìm kiếm danh sách địa danh gợi ý
 * @param {string} query 
 * @returns {Promise<Object>} Response data
 */
export const searchLocationSuggestions = async (query) => {
  try {
    const response = await apiClient.get('/weather/geocode', { params: { q: query } });
    return response.data;
  } catch (error) {
    console.error('Error fetching location suggestions:', error);
    throw error;
  }
};

/**
 * Lấy tổng quan thời tiết (Tương thích ngược)
 * @param {Object} params 
 * @returns {Promise<Object>} Response data
 */
export const getWeatherOverview = async (params = {}) => {
  try {
    const response = await apiClient.get('/weather/overview', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching weather overview:', error);
    throw error;
  }
};

/**
 * Lấy thời tiết theo khu canh tác (Tương thích ngược)
 * @param {string} areaId 
 * @returns {Promise<Object>} Response data
 */
export const getWeatherByArea = async (areaId) => {
  try {
    const response = await apiClient.get(`/weather/area/${areaId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching weather by area:', error);
    throw error;
  }
};
