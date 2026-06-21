import { apiClient } from "./client";
import type { Movie, MoviesResponse, CreateMovieInput } from "@/types";

export interface MovieFilters {
  genre?: string;
  language?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const moviesApi = {
  list: (filters: MovieFilters = {}) =>
    apiClient
      .get<MoviesResponse>("/api/movies", { params: filters })
      .then((r) => r.data),

  getById: (movieId: string) =>
    apiClient.get<Movie>(`/api/movies/${movieId}`).then((r) => r.data),

  create: (data: CreateMovieInput) =>
    apiClient.post<Movie>("/api/movies", data).then((r) => r.data),

  update: (movieId: string, data: Partial<CreateMovieInput>) =>
    apiClient.patch<Movie>(`/api/movies/${movieId}`, data).then((r) => r.data),

  deactivate: (movieId: string) =>
    apiClient.delete(`/api/movies/${movieId}`).then((r) => r.data),
};
