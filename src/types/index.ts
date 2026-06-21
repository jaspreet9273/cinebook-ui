// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  role: "user" | "admin" | "theatre_owner";
  isVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ─── Movie ────────────────────────────────────────────────────────────────────
export interface Movie {
  movieId: string;
  title: string;
  description: string;
  genre: string[];
  language: string[];
  duration: number;
  rating: "U" | "UA" | "A" | "S";
  director: string;
  cast: string[];
  releaseDate: string;
  posterUrl?: string;
  trailerUrl?: string;
  isActive: boolean;
}

export interface MoviesResponse {
  data: Movie[];
  total: number;
  page: number;
  pages: number;
}

// ─── Theatre ──────────────────────────────────────────────────────────────────
export interface SeatLayout {
  row: string;
  seats: Array<{
    seatId: string;
    number: number;
    type: SeatType;
    isActive: boolean;
  }>;
}

export interface Screen {
  screenId: string;
  name: string;
  totalSeats: number;
  formats: ShowFormat[];
  seatLayout: SeatLayout[];
}

export interface Theatre {
  theatreId: string;
  name: string;
  city: string;
  address: string;
  pincode: string;
  amenities: string[];
  screens: Screen[];
  isActive: boolean;
}

// ─── Show ─────────────────────────────────────────────────────────────────────
export type ShowFormat = "2D" | "3D" | "IMAX" | "4DX";
export type SeatType = "standard" | "premium" | "recliner" | "couple";
export type SeatStatus = "available" | "reserved" | "booked" | "maintenance";

export interface ShowSeat {
  seatId: string;
  row: string;
  number: number;
  type: SeatType;
  price: number;
  status: SeatStatus;
  reservedUntil?: string;
}

export interface ShowPricing {
  standard: number;
  premium: number;
  recliner: number;
  couple: number;
}

export interface Show {
  showId: string;
  movieId: string;
  theatreId: string;
  screenId: string;
  showTime: string;
  language: string;
  format: ShowFormat;
  totalSeats: number;
  availableSeats: number;
  pricing: ShowPricing;
  isActive: boolean;
}

export interface ShowSeatsResponse {
  showId: string;
  availableSeats: number;
  seats: ShowSeat[];
}

// ─── Booking ──────────────────────────────────────────────────────────────────
export type BookingStatus =
  | "pending"
  | "payment_processing"
  | "confirmed"
  | "cancelled"
  | "expired"
  | "refunded";

export interface BookedSeat {
  seatId: string;
  row: string;
  number: number;
  type: SeatType;
  price: number;
}

export interface Booking {
  bookingId: string;
  userId: string;
  showId: string;
  movieId: string;
  theatreId: string;
  seats: BookedSeat[];
  status: BookingStatus;
  totalAmount: number;
  convenienceFee: number;
  currency: string;
  expiresAt: string;
  confirmationCode?: string;
  cancelReason?: string;
  createdAt: string;
}

export interface CreateBookingResponse {
  bookingId: string;
  status: BookingStatus;
  totalAmount: number;
  convenienceFee: number;
  currency: string;
  expiresAt: string;
  seats: BookedSeat[];
  isIdempotentReplay: boolean;
}

export interface BookingsResponse {
  data: Booking[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// ─── Payment ──────────────────────────────────────────────────────────────────
export type PaymentStatus =
  | "initiated"
  | "pending"
  | "success"
  | "failed"
  | "refunded"
  | "refund_pending";

export interface Payment {
  paymentId: string;
  bookingId: string;
  userId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpayRefundId?: string;
  failureReason?: string;
  createdAt: string;
}

export interface CreateOrderResponse {
  paymentId: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  currency: string;
  status: string;
}

// ─── Admin ────────────────────────────────────────────────────────────────────
export interface CreateMovieInput {
  title: string;
  description: string;
  genre: string[];
  language: string[];
  duration: number;
  rating: "U" | "UA" | "A" | "S";
  director: string;
  releaseDate: string;
  posterUrl?: string;
  trailerUrl?: string;
  cast?: string[];
}

export interface CreateTheatreInput {
  name: string;
  city: string;
  address: string;
  pincode: string;
  amenities?: string[];
  screens: Array<{
    name: string;
    totalSeats: number;
    formats: ShowFormat[];
    rows: Array<{
      row: string;
      count: number;
      type: SeatType;
    }>;
  }>;
}

export interface CreateShowInput {
  movieId: string;
  theatreId: string;
  screenId: string;
  showTime: string;
  language: string;
  format: ShowFormat;
  pricing: ShowPricing;
}

// ─── API Error ────────────────────────────────────────────────────────────────
export interface ApiError {
  error: string;
  code: string;
  correlationId?: string;
}
