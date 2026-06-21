import { apiClient } from "./client";
import type { Show, ShowSeatsResponse, CreateShowInput } from "@/types";

export interface ShowFilters {
  movieId?: string;
  theatreId?: string;
  city?: string;
  date?: string;
  language?: string;
  format?: string;
  page?: number;
  limit?: number;
}

export const showsApi = {
  list: (filters: ShowFilters = {}) =>
    apiClient
      .get<Show[]>("/api/shows", { params: filters })
      .then((r) => r.data),

  getById: (showId: string) =>
    apiClient.get<Show>(`/api/shows/${showId}`).then((r) => r.data),

  getSeats: (showId: string) =>
    apiClient
      .get<ShowSeatsResponse>(`/api/shows/${showId}/seats`)
      .then((r) => r.data),

  create: (data: CreateShowInput) =>
    apiClient.post<Show>("/api/shows", data).then((r) => r.data),

  deactivate: (showId: string) =>
    apiClient.delete(`/api/shows/${showId}`).then((r) => r.data),
};
