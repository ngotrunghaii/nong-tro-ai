import apiClient from './apiClient';

export const feedbackService = {
  createFeedback: async (feedbackData) => {
    const response = await apiClient.post('/feedback', feedbackData);
    return response.data;
  },

  getMyFeedback: async () => {
    const response = await apiClient.get('/feedback/my-feedback');
    return response.data;
  }
};
