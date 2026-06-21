import { apiClient } from "./client";
import type { AuthResponse, User } from "@/types";

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    apiClient
      .post<AuthResponse>("/api/auth/register", data)
      .then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>("/api/auth/login", data).then((r) => r.data),

  logout: (refreshToken: string) =>
    apiClient.post("/api/auth/logout", { refreshToken }),

  refresh: (refreshToken: string) =>
    apiClient
      .post<AuthResponse>("/api/auth/refresh", { refreshToken })
      .then((r) => r.data),

  me: () => apiClient.get<User>("/api/auth/me").then((r) => r.data),
};
