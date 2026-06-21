import { useLocation, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Ticket, Home } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { bookingsApi } from "@/api";
import { formatCurrency, formatDate, formatShowTime } from "@/lib/utils";

export function BookingSuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingId = location.state?.bookingId as string | undefined;

  const { data: booking, isLoading } = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => bookingsApi.getById(bookingId!),
    enabled: !!bookingId,
    staleTime: 1000 * 60 * 10,
  });

  if (!bookingId) {
    navigate("/");
    return null;
  }

  if (isLoading)
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* ── Success header ──────────────────────────────────────────────────── */}
      <div className="text-center space-y-3 py-6">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold">Booking Confirmed!</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your tickets have been booked successfully
          </p>
        </div>
      </div>

      {/* ── Ticket ──────────────────────────────────────────────────────────── */}
      {booking && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {/* Ticket header */}
          <div className="bg-green-500/10 border-b border-border px-4 py-3 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium text-green-400">
              Your Ticket
            </span>
            {booking.confirmationCode && (
              <span className="ml-auto text-xs font-mono font-bold text-green-400">
                {booking.confirmationCode}
              </span>
            )}
          </div>

          <div className="p-4 space-y-4">
            {/* Booking ID */}
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Booking ID</p>
              <p className="font-mono font-medium text-sm">
                {booking.bookingId}
              </p>
            </div>

            <Separator />

            {/* Show info */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Date</p>
                <p className="font-medium">{formatDate(booking.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Time</p>
                <p className="font-medium">
                  {formatShowTime(booking.createdAt)}
                </p>
              </div>
            </div>

            <Separator />

            {/* Seats */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Seats</p>
              <div className="flex flex-wrap gap-2">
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
            </div>

            <Separator />

            {/* Amount */}
            <div className="flex justify-between font-semibold">
              <span>Amount Paid</span>
              <span className="text-green-400">
                {formatCurrency(booking.totalAmount)}
              </span>
            </div>
          </div>

          {/* Ticket footer — dashed border effect */}
          <div className="border-t border-dashed border-border px-4 py-3 text-center">
            <p className="text-xs text-muted-foreground">
              Show this ticket at the entrance · Carry a valid ID
            </p>
          </div>
        </div>
      )}

      {/* ── Actions ─────────────────────────────────────────────────────────── */}
      <div className="flex gap-3">
        <Button variant="outline" className="flex-1" asChild>
          <Link to="/my-bookings">
            <Ticket className="w-4 h-4 mr-2" />
            My Bookings
          </Link>
        </Button>
        <Button className="flex-1 bg-red-500 hover:bg-red-600" asChild>
          <Link to="/">
            <Home className="w-4 h-4 mr-2" />
            Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
