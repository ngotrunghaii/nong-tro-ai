import React, { createContext, useContext, useState, useEffect } from 'react';
import { authStorage } from '../utils/authStorage';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = authStorage.getUser();
    const storedToken = authStorage.getToken();
    
    if (storedUser && storedToken) {
      setUser(storedUser);
      setToken(storedToken);
    }
    setIsLoading(false);
  }, []);

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    authStorage.setUser(userData);
    authStorage.setToken(userToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    authStorage.clearAll();
  };

  const updateUser = (newUserData) => {
    setUser(newUserData);
    authStorage.setUser(newUserData);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
