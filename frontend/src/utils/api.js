import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/v1";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("cypher_user_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (error.response?.status === 429) {
      const retryAfter = error.response?.data?.retry_after || 60;
      console.warn(`Rate limited. Retry after ${retryAfter}s`);
    }

    if (error.response?.data?.error) {
      const wrapped = new Error(error.response.data.error);
      wrapped.status = error.response?.status;
      wrapped.response = error.response;
      return Promise.reject(wrapped);
    }

    if (error.response?.status) {
      const fallback = new Error(error.message || "Error de red");
      fallback.status = error.response.status;
      fallback.response = error.response;
      return Promise.reject(fallback);
    }

    return Promise.reject(error);
  }
);

api.upload = (url, formData) =>
  api.post(url, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });