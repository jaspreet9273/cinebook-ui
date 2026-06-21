import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  MapPin,
  Calendar,
  Clock,
  Ticket,
  CreditCard,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { bookingsApi } from "@/api";
import { paymentsApi } from "@/api";
import { formatCurrency, formatDate, formatShowTime, cn } from "@/lib/utils";
import type { ApiError } from "@/types";
import { AxiosError } from "axios";
import { useState } from "react";

export function BookingConfirmPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingId = location.state?.bookingId as string | undefined;

  const [isPaying, setIsPaying] = useState(false);

  // Redirect if no bookingId in state
  useEffect(() => {
    if (!bookingId) {
      toast.error("No booking found");
      navigate("/");
    }
  }, [bookingId, navigate]);

  const { data: booking, isLoading } = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => bookingsApi.getById(bookingId!),
    enabled: !!bookingId,
    staleTime: 0,
  });

  // ── Expiry countdown ──────────────────────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    if (!booking?.expiresAt) return;
    const interval = setInterval(() => {
      const diff = new Date(booking.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("Expired");
        clearInterval(interval);
        toast.error("Booking expired — seats released");
        navigate("/");
        return;
      }
      const mins = Math.floor(diff / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setTimeLeft(`${mins}:${secs.toString().padStart(2, "0")}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [booking?.expiresAt, navigate]);

  const handlePayment = async () => {
    if (!booking) return;
    setIsPaying(true);

    try {
      // ── Step 1: Create Razorpay order ──────────────────────────────────────
      const order = await paymentsApi.createOrder({
        bookingId: booking.bookingId,
        amount: booking.totalAmount,
      });

      // ── Step 2: Open Razorpay checkout ─────────────────────────────────────
      // TODO: Uncomment when Razorpay keys are configured
      /*
      const options = {
        key:         order.razorpayKeyId,
        amount:      order.amount * 100, // paise
        currency:    order.currency,
        name:        'CineBook',
        description: `Booking ${booking.bookingId}`,
        order_id:    order.razorpayOrderId,
        handler: async (response: {
          razorpay_order_id:   string
          razorpay_payment_id: string
          razorpay_signature:  string
        }) => {
          try {
            await paymentsApi.verify({
              razorpayOrderId:   response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            toast.success('Payment successful!')
            navigate('/booking/success', { state: { bookingId: booking.bookingId } })
          } catch {
            toast.error('Payment verification failed')
          }
        },
        prefill: {
          name:  booking.userId,
          email: '',
        },
        theme: { color: '#ef4444' },
        modal: {
          ondismiss: () => {
            toast.info('Payment cancelled')
            setIsPaying(false)
          },
        },
      }
      const rzp = new (window as any).Razorpay(options)
      rzp.open()
      */

      // ── MOCK: Simulate successful payment in dev ────────────────────────────
      toast.info("Payment mocked — Razorpay not configured");
      await new Promise((r) => setTimeout(r, 1000));
      navigate("/booking/success", {
        state: {
          bookingId: booking.bookingId,
          razorpayOrderId: order.razorpayOrderId,
        },
      });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiError>;
      toast.error(
        axiosErr.response?.data?.error ?? "Payment failed. Try again.",
      );
      setIsPaying(false);
    }
  };

  if (!bookingId) return null;
  if (isLoading) return <BookingConfirmSkeleton />;

  if (!booking)
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Booking not found</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => navigate("/")}
        >
          Go home
        </Button>
      </div>
    );

  const isExpired = new Date(booking.expiresAt) < new Date();

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* ── Back ────────────────────────────────────────────────────────────── */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back
      </button>

      <div className="space-y-1">
        <h1 className="text-xl font-bold">Confirm Booking</h1>
        <p className="text-sm text-muted-foreground">
          Review your booking before payment
        </p>
      </div>

      {/* ── Expiry timer ────────────────────────────────────────────────────── */}
      {!isExpired && timeLeft && (
        <div
          className={cn(
            "flex items-center gap-2 text-sm px-3 py-2 rounded-lg",
            timeLeft === "Expired"
              ? "bg-red-500/10 text-red-400"
              : "bg-yellow-500/10 text-yellow-400",
          )}
        >
          <Clock className="w-4 h-4 shrink-0" />
          Seats held for <span className="font-mono font-bold">{timeLeft}</span>
          — complete payment before time runs out
        </div>
      )}

      {/* ── Booking summary ─────────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {/* Header */}
        <div className="bg-red-500/10 border-b border-border px-4 py-3 flex items-center gap-2">
          <Ticket className="w-4 h-4 text-red-400" />
          <span className="text-sm font-medium">Booking Summary</span>
          <span className="ml-auto text-xs text-muted-foreground font-mono">
            {booking.bookingId}
          </span>
        </div>

        <div className="p-4 space-y-4">
          {/* Show details */}
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">{formatDate(booking.createdAt)}</p>
                <p className="text-muted-foreground">
                  {formatShowTime(booking.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-muted-foreground">{booking.theatreId}</p>
            </div>
          </div>

          <Separator />

          {/* Seats */}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Seats
            </p>
            <div className="flex flex-wrap gap-2">
              {booking.seats.map((seat) => (
                <Badge key={seat.seatId} variant="outline" className="text-xs">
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

          {/* Pricing */}
          <div className="space-y-2">
            {booking.seats.map((seat) => (
              <div key={seat.seatId} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {seat.row}
                  {seat.number} ({seat.type})
                </span>
                <span>{formatCurrency(seat.price)}</span>
              </div>
            ))}
            {booking.convenienceFee > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Convenience fee</span>
                <span>{formatCurrency(booking.convenienceFee)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatCurrency(booking.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Pay button ──────────────────────────────────────────────────────── */}
      <Button
        onClick={handlePayment}
        disabled={isPaying || isExpired}
        className="w-full bg-red-500 hover:bg-red-600 h-12 text-base"
      >
        {isPaying ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4 mr-2" /> Pay{" "}
            {formatCurrency(booking.totalAmount)}
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Secured by Razorpay · SSL encrypted
      </p>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function BookingConfirmSkeleton() {
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-lg" />
    </div>
  );
}
