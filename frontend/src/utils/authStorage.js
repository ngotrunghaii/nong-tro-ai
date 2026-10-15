export const isValidSessionUser = (user) =>
  !!user && typeof user === 'object' && !Array.isArray(user) &&
  typeof (user._id || user.id) === 'string' && !!(user._id || user.id) &&
  typeof user.fullName === 'string' &&
  ['farmer', 'admin'].includes(user.role) &&
  (user.isActive === undefined || typeof user.isActive === 'boolean');

let sessionRevision = 0;
const TOKEN_KEY = 'nong_tro_ai_token';
const USER_KEY = 'nong_tro_ai_user';

export const authStorage = {
  getRevision: () => sessionRevision,
  getToken: () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || token === 'undefined' || token === 'null' || token.trim() !== token || /\s/.test(token)) return null;
      return token;
    } catch (err) {
      console.warn('[authStorage] Lỗi khi đọc token từ localStorage:', err);
      return null;
    }
  },

  setToken: (token) => {
    sessionRevision++;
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
    sessionRevision++;
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch { /* Storage may be unavailable; keep the in-memory session cleared. */ }
  },

  getUser: () => {
    try {
      const userStr = localStorage.getItem(USER_KEY);
      if (!userStr || userStr === 'undefined' || userStr === 'null') return null;
      const user = JSON.parse(userStr);
      if (!isValidSessionUser(user)) {
        localStorage.removeItem(USER_KEY);
        return null;
      }
      return user;
    } catch (err) {
      console.warn('[authStorage] Dữ liệu user trong localStorage bị hỏng, tự động xóa auth data:', err);
      try {
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(TOKEN_KEY);
      } catch { /* Storage may be unavailable; keep the in-memory session cleared. */ }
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
    } catch { /* Storage may be unavailable; keep the in-memory session cleared. */ }
  },

  clearAll: () => {
    sessionRevision++;
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* Storage may be unavailable; keep the in-memory session cleared. */ }
  },
};
