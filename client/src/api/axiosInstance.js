import axios from 'axios';

// Create a custom Axios instance
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send cookies in cross-origin requests
});

// Request interceptor (for adding tokens if stored in localStorage, although HttpOnly cookies are preferred)
axiosInstance.interceptors.request.use(
  (config) => {
    // Modify config before request is sent
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor (for global error handling)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle specific errors like 401 Unauthorized globally
    if (error.response && error.response.status === 401) {
      console.warn('Unauthorized request, redirecting to login...');
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
