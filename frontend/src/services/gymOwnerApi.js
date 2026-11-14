import axios from 'axios';

const gymOwnerApi = axios.create({
  baseURL: import.meta.env.VITE_GATEWAY_URL || import.meta.env.VITE_GYM_OWNER_API_URL || 'http://localhost:5050',
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

gymOwnerApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default gymOwnerApi;
