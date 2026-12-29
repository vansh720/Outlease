import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_BASE_URL });

export const AUTH_EXPIRED = "outlease:auth-expired";

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = token;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  if (axios.isCancel(error)) return Promise.reject(error);
  const usedToken = error.config?.headers?.Authorization;
  // Ignore answers to requests made before the user logged in again
  if (error.response?.status === 401 && usedToken && usedToken === localStorage.getItem("token")) {
    window.dispatchEvent(new Event(AUTH_EXPIRED));
  }
  // Callers can show error.message directly
  error.message =
    error.response?.data?.message ||
    (error.response ? "Something went wrong. Please try again" : "Could not reach the server");
  return Promise.reject(error);
});

export default api;
