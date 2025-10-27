import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('campus-pulse-token');
    const savedUser = localStorage.getItem('campus-pulse-user');
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password });
    const { token: newToken, user: newUser } = response.data;
    
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('campus-pulse-token', newToken);
    localStorage.setItem('campus-pulse-user', JSON.stringify(newUser));
    
    return newUser;
  };

  const signup = async (email, password, name, role) => {
    const response = await axios.post(`${API}/auth/signup`, { email, password, name, role });
    const { token: newToken, user: newUser } = response.data;
    
    if (role === 'student') {
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('campus-pulse-token', newToken);
      localStorage.setItem('campus-pulse-user', JSON.stringify(newUser));
    }
    
    return newUser;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('campus-pulse-token');
    localStorage.removeItem('campus-pulse-user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('campus-pulse-user', JSON.stringify(updatedUser));
  };

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${token}` }
  });

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, updateUser, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
};