import { AUTH_ERROR_CODES } from '../utils/authErrorCodes';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authStorage, isValidSessionUser } from '../utils/authStorage';
import apiClient, { subscribeSessionInvalidation } from '../services/apiClient';

const AuthContext = createContext();
// Existing architecture colocates the hook with its Context.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

const sessionMessages = {
  ACCOUNT_LOCKED: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.',
  SESSION_INVALID: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [verificationError, setVerificationError] = useState(null);
  const [sessionNotice, setSessionNotice] = useState(null);
  const [sessionRevision, setSessionRevision] = useState(authStorage.getRevision());
  const verificationGeneration = useRef(0);

  const logout = useCallback((code) => {
    verificationGeneration.current++;
    authStorage.clearAll();
    setSessionRevision(authStorage.getRevision());
    setUser(null);
    setToken(null);
    setIsLoading(false);
    setVerificationError(null);
    setSessionNotice(sessionMessages[code] || null);
  }, []);

  const verifySession = useCallback(async () => {
    const generation = ++verificationGeneration.current;
    // Validate cached data; only /me can establish access or role.
    authStorage.getUser();
    const storedToken = authStorage.getToken();
    if (!storedToken) {
      logout();
      return;
    }
    const revision = authStorage.getRevision();
    const isCurrent = () => generation === verificationGeneration.current &&
      storedToken === authStorage.getToken() && revision === authStorage.getRevision();
    setUser(null);
    setToken(null);
    setIsLoading(true);
    setVerificationError(null);
    try {
      const response = await apiClient.get('/auth/me', { skipAuthRedirect: true });
      if (!isCurrent()) return;
      const verifiedUser = response.data?.data?.user;
      if (!response.data?.success || !isValidSessionUser(verifiedUser) || verifiedUser.isActive !== true) {
        throw new Error('Invalid session response');
      }
      authStorage.setUser(verifiedUser);
      setUser(verifiedUser);
      setToken(storedToken);
      setSessionNotice(null);
    } catch (error) {
      if (!isCurrent()) return;
      const code = error.response?.data?.code;
      if (error.response?.status === 401 || code === AUTH_ERROR_CODES.ACCOUNT_LOCKED) {
        logout(code === AUTH_ERROR_CODES.ACCOUNT_LOCKED ? code : AUTH_ERROR_CODES.SESSION_INVALID);
      } else {
        setVerificationError('Chưa thể xác minh phiên đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    const unsubscribe = subscribeSessionInvalidation(logout);
    let active = true;
    queueMicrotask(() => { if (active) verifySession(); });
    return () => {
      active = false;
      // This ref is a request generation counter, not a DOM ref.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      verificationGeneration.current++;
      unsubscribe();
    };
  }, [logout, verifySession]);

  const login = useCallback((userData, userToken) => {
    if (!isValidSessionUser(userData) || userData.isActive !== true ||
        typeof userToken !== 'string' || !userToken || /\s/.test(userToken)) {
      throw new Error('Dữ liệu phiên đăng nhập không hợp lệ.');
    }
    verificationGeneration.current++;
    authStorage.setUser(userData);
    authStorage.setToken(userToken);
    setSessionRevision(authStorage.getRevision());
    setUser(userData);
    setToken(userToken);
    setIsLoading(false);
    setVerificationError(null);
    setSessionNotice(null);
  }, []);

  const updateUser = useCallback((newUserData) => {
    setUser(newUserData);
    authStorage.setUser(newUserData);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, sessionRevision, login, logout, updateUser, isLoading,
      verificationError, retryVerification: verifySession, sessionNotice }}>
      {children}
    </AuthContext.Provider>
  );
};
