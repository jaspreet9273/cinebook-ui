import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "@/lib/constants";
import type { ApiError } from "@/types";

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// ─── Public routes that should never trigger token refresh ────────────────────
const AUTH_ROUTES = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
];

const isAuthRoute = (url?: string) =>
  AUTH_ROUTES.some((route) => url?.includes(route));

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 10_000,
});

// ─── Request interceptor — attach JWT ─────────────────────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err),
);

// ─── Response interceptor — handle 401 + token refresh ───────────────────────
apiClient.interceptors.response.use(
  (res) => res,
  async (err: AxiosError<ApiError>) => {
    const original = err.config as RetryConfig;

    // Auth routes must fail normally — never attempt refresh
    // Prevents login/register 401 errors from causing a redirect loop
    if (isAuthRoute(original?.url)) {
      return Promise.reject(err);
    }

    // Token expired — attempt silent refresh once
    if (err.response?.status === 401 && !original?._retry) {
      original._retry = true;

      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        // No refresh token — user needs to log in
        localStorage.removeItem("accessToken");
        window.location.href = "/login";
        return Promise.reject(err);
      }

      try {
        const { data } = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
          refreshToken,
        });

        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);

        // Retry original request with new token
        if (original.headers) {
          original.headers.Authorization = `Bearer ${data.accessToken}`;
        }
        return apiClient(original);
      } catch {
        // Refresh failed — session expired, force logout
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(err);
      }
    }

    return Promise.reject(err);
  },
);
