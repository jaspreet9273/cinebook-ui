import { apiClient } from "./client";
import type { Booking, BookingsResponse, CreateBookingResponse } from "@/types";

export const bookingsApi = {
  create: (data: {
    showId: string;
    seatIds: string[];
    idempotencyKey: string;
  }) =>
    apiClient
      .post<CreateBookingResponse>("/api/bookings", data)
      .then((r) => r.data),

  list: (params: { page?: number; limit?: number } = {}) =>
    apiClient
      .get<BookingsResponse>("/api/bookings", { params })
      .then((r) => r.data),

  getById: (bookingId: string) =>
    apiClient.get<Booking>(`/api/bookings/${bookingId}`).then((r) => r.data),

  cancel: (bookingId: string, reason?: string) =>
    apiClient
      .delete(`/api/bookings/${bookingId}`, { data: { reason } })
      .then((r) => r.data),
};
