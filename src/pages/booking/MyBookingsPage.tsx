import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Ticket, XCircle, Loader2, Film } from "lucide-react";
import { toast } from "sonner";
import { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { bookingsApi } from "@/api";
import {
  formatCurrency,
  formatDate,
  formatShowTime,
  getBookingStatusColor,
  cn,
} from "@/lib/utils";
import type { Booking, ApiError } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending Payment",
  payment_processing: "Processing",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired",
  refunded: "Refunded",
};

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-bookings", page],
    queryFn: () => bookingsApi.list({ page, limit: 10 }),
    staleTime: 1000 * 60,
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) =>
      bookingsApi.cancel(bookingId, "Cancelled by user"),
    onSuccess: () => {
      toast.success("Booking cancelled successfully");
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (err: AxiosError<ApiError>) => {
      toast.error(err.response?.data?.error ?? "Failed to cancel booking");
    },
  });

  if (isLoading) return <MyBookingsSkeleton />;

  if (isError)
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Failed to load bookings</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
      </div>
    );

  const bookings = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Ticket className="w-6 h-6 text-red-500" />
        <div>
          <h1 className="text-2xl font-bold">My Bookings</h1>
          <p className="text-sm text-muted-foreground">
            {pagination?.total ?? 0} booking
            {(pagination?.total ?? 0) !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* ── Empty state ───────────────────────────────────────────────────── */}
      {bookings.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Film className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">No bookings yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Browse movies and book your first ticket
            </p>
          </div>
          <Button asChild className="bg-red-500 hover:bg-red-600">
            <Link to="/movies">Browse Movies</Link>
          </Button>
        </div>
      ) : (
        <>
          {/* ── Booking list ──────────────────────────────────────────────── */}
          <div className="space-y-3">
            {bookings.map((booking) => {
              const canCancel = ["pending", "payment_processing"].includes(
                booking.status,
              );

              return (
                <div
                  key={booking.bookingId}
                  className="bg-card border border-border rounded-xl overflow-hidden"
                >
                  {/* Status bar */}
                  <div
                    className={cn(
                      "px-4 py-2 flex items-center justify-between text-xs font-medium",
                      getBookingStatusColor(booking.status),
                    )}
                  >
                    <span>
                      {STATUS_LABELS[booking.status] ?? booking.status}
                    </span>
                    <span className="font-mono opacity-70">
                      {booking.bookingId}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Show info */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-semibold">
                          {formatDate(booking.createdAt)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatShowTime(booking.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {formatCurrency(booking.totalAmount)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {booking.seats.length} seat
                          {booking.seats.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    {/* Seats */}
                    <div className="flex flex-wrap gap-1.5">
                      {booking.seats.map((seat) => (
                        <Badge
                          key={seat.seatId}
                          variant="outline"
                          className="text-xs"
                        >
                          {seat.row}
                          {seat.number}
                          <span className="ml-1 text-muted-foreground capitalize">
                            · {seat.type}
                          </span>
                        </Badge>
                      ))}
                    </div>

                    <Separator />

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">
                        Booked{" "}
                        {format(
                          new Date(booking.createdAt),
                          "dd MMM yyyy, hh:mm a",
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {canCancel && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-8 text-xs gap-1"
                            onClick={() => setCancelTarget(booking)}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </Button>
                        )}
                        {booking.status === "confirmed" &&
                          booking.confirmationCode && (
                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                              {booking.confirmationCode}
                            </Badge>
                          )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Pagination ────────────────────────────────────────────────── */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Page {page} of {pagination.pages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pagination.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Cancel dialog ─────────────────────────────────────────────────── */}
      <Dialog open={!!cancelTarget} onOpenChange={() => setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to cancel this booking?
            </p>
            {cancelTarget && (
              <div className="bg-muted rounded-lg p-3 text-sm space-y-1">
                <p className="font-medium font-mono">
                  {cancelTarget.bookingId}
                </p>
                <p className="text-muted-foreground">
                  {cancelTarget.seats.length} seat
                  {cancelTarget.seats.length !== 1 ? "s" : ""} ·{" "}
                  {formatCurrency(cancelTarget.totalAmount)}
                </p>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Seats will be released immediately. Refunds are processed within
              5-7 business days.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() =>
                cancelTarget && cancelMutation.mutate(cancelTarget.bookingId)
              }
            >
              {cancelMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                  Cancelling...
                </>
              ) : (
                "Cancel Booking"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MyBookingsSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
