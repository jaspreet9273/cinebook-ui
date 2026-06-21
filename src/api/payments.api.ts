import { apiClient } from "./client";
import type { Payment, CreateOrderResponse } from "@/types";

export const paymentsApi = {
  createOrder: (data: { bookingId: string; amount: number }) =>
    apiClient
      .post<CreateOrderResponse>("/api/payments/orders", data)
      .then((r) => r.data),

  verify: (data: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => apiClient.post("/api/payments/verify", data).then((r) => r.data),

  getByBooking: (bookingId: string) =>
    apiClient
      .get<Payment>(`/api/payments/booking/${bookingId}`)
      .then((r) => r.data),

  refund: (paymentId: string, amount?: number) =>
    apiClient
      .post(`/api/payments/${paymentId}/refund`, { amount })
      .then((r) => r.data),
};
