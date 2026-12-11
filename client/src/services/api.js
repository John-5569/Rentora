import axios from 'axios';
import { tokenStorage } from '../utils/storage.js';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const unauthorized = error.response?.status === 401;
    const isAuthAttempt = error.config?.url?.startsWith('/auth/login');
    if (unauthorized && !isAuthAttempt && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event('rentora:session-expired'));
    }
    return Promise.reject(error);
  }
);
