import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";

import { MainLayout } from "@/components/layout/MainLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AdminRoute } from "@/components/layout/AdminRoute";

import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";

import { MoviesPage } from "@/pages/movies/MoviesPage";
import { MovieDetailPage } from "@/pages/movies/MovieDetailPage";
import { SeatSelectionPage } from "@/pages/booking/SeatSelectionPage";
import { BookingConfirmPage } from "@/pages/booking/BookingConfirmPage";
import { BookingSuccessPage } from "@/pages/booking/BookingSuccessPage";
import { MyBookingsPage } from "@/pages/booking/MyBookingsPage";
import { ProfilePage } from "@/pages/user/ProfilePage";

import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminMoviesPage } from "@/pages/admin/AdminMoviesPage";
import { AdminTheatresPage } from "@/pages/admin/AdminTheatresPage";
import { AdminShowsPage } from "@/pages/admin/AdminShowsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 0,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<MainLayout />}>
            <Route index element={<Navigate to="/movies" replace />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/movies/:movieId" element={<MovieDetailPage />} />

            <Route element={<ProtectedRoute />}>
              <Route
                path="/shows/:showId/seats"
                element={<SeatSelectionPage />}
              />
              <Route path="/booking/confirm" element={<BookingConfirmPage />} />
              <Route path="/booking/success" element={<BookingSuccessPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/movies" element={<AdminMoviesPage />} />
              <Route path="/admin/theatres" element={<AdminTheatresPage />} />
              <Route path="/admin/shows" element={<AdminShowsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
