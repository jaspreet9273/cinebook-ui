import { apiClient } from "./client";
import type { Theatre, CreateTheatreInput } from "@/types";

export const theatresApi = {
  listByCity: (city: string) =>
    apiClient
      .get<Theatre[]>("/api/theatres", { params: { city } })
      .then((r) => r.data),

  getById: (theatreId: string) =>
    apiClient.get<Theatre>(`/api/theatres/${theatreId}`).then((r) => r.data),

  create: (data: CreateTheatreInput) =>
    apiClient.post<Theatre>("/api/theatres", data).then((r) => r.data),

  update: (
    theatreId: string,
    data: Partial<Omit<CreateTheatreInput, "screens">>,
  ) =>
    apiClient
      .patch<Theatre>(`/api/theatres/${theatreId}`, data)
      .then((r) => r.data),
};
