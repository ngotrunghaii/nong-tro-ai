import apiClient from './apiClient';

const listeners = new Set();
const notifyChanged = () => listeners.forEach((listener) => listener());
// These requests run in the background; an expired session is handled by the next action the user takes.
const background = { skipAuthRedirect: true };

export const notificationService = {
  /** Runs `listener` after this tab marks something as read. */
  onChanged: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  list: async () => {
    const { data } = await apiClient.get('/notifications', background);
    if (!data?.success || !Array.isArray(data.data?.items) || !Number.isInteger(data.data.unread)) {
      throw new Error('Invalid notification response');
    }
    return data.data;
  },

  markRead: async ({ type, feedbackId }) => {
    await apiClient.post('/notifications/read', { type, feedbackId }, background);
    notifyChanged();
  },

  /** `before`: the newest notification shown, so one that arrives meanwhile stays unread. */
  markAllRead: async (before) => {
    await apiClient.post('/notifications/read-all', { before }, background);
    notifyChanged();
  },
};
