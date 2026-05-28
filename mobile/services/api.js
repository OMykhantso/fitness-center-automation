import axios from 'axios';
import API_BASE, { getStorageItem } from '../config';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

export const setAuthToken = (token) => {
  if (token) api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  else delete api.defaults.headers.common['Authorization'];
};

export default api;
