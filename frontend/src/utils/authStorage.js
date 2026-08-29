const TOKEN_KEY = 'nong_tro_ai_token';
const USER_KEY = 'nong_tro_ai_user';

export const authStorage = {
  getToken: () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || token === 'undefined' || token === 'null') return null;
      return token;
    } catch (err) {
      console.warn('[authStorage] Lỗi khi đọc token từ localStorage:', err);
      return null;
    }
  },

  setToken: (token) => {
    try {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch (err) {
      console.warn('[authStorage] Lỗi khi lưu token vào localStorage:', err);
    }
  },

  removeToken: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },

  getUser: () => {
    try {
      const userStr = localStorage.getItem(USER_KEY);
      if (!userStr || userStr === 'undefined' || userStr === 'null') return null;
      return JSON.parse(userStr);
    } catch (err) {
      console.warn('[authStorage] Dữ liệu user trong localStorage bị hỏng, tự động xóa auth data:', err);
      try {
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(TOKEN_KEY);
      } catch {}
      return null;
    }
  },

  setUser: (user) => {
    try {
      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch (err) {
      console.warn('[authStorage] Lỗi khi lưu user vào localStorage:', err);
    }
  },

  removeUser: () => {
    try {
      localStorage.removeItem(USER_KEY);
    } catch {}
  },

  clearAll: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {}
  },
};
