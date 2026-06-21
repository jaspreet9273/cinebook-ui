import { useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Monitor, Loader2, Clock } from "lucide-react";
import { toast } from "sonner";
import { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

import { showsApi } from "@/api";
import { bookingsApi } from "@/api";
import {
  generateIdempotencyKey,
  formatCurrency,
  formatShowTime,
  formatDate,
  cn,
} from "@/lib/utils";
import { MAX_SEATS_PER_BOOKING } from "@/lib/constants";
import type { ShowSeat, SeatType, ApiError } from "@/types";

// ─── Seat type config ─────────────────────────────────────────────────────────
const SEAT_CONFIG: Record<
  SeatType,
  { label: string; color: string; selectedColor: string }
> = {
  standard: {
    label: "Standard",
    color: "bg-zinc-700 hover:bg-zinc-600",
    selectedColor: "bg-blue-500 hover:bg-blue-400",
  },
  premium: {
    label: "Premium",
    color: "bg-zinc-700 hover:bg-zinc-600",
    selectedColor: "bg-purple-500 hover:bg-purple-400",
  },
  recliner: {
    label: "Recliner",
    color: "bg-zinc-700 hover:bg-zinc-600",
    selectedColor: "bg-amber-500 hover:bg-amber-400",
  },
  couple: {
    label: "Couple",
    color: "bg-zinc-700 hover:bg-zinc-600",
    selectedColor: "bg-rose-500 hover:bg-rose-400",
  },
};

const LEGEND = [
  { label: "Available", className: "bg-zinc-700" },
  { label: "Selected", className: "bg-blue-500" },
  { label: "Booked", className: "bg-zinc-900 border border-zinc-700" },
  { label: "Premium", className: "bg-purple-500" },
  { label: "Recliner", className: "bg-amber-500" },
  { label: "Couple", className: "bg-rose-500" },
];

export function SeatSelectionPage() {
  const { showId } = useParams<{ showId: string }>();
  const navigate = useNavigate();

  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(
    new Set(),
  );
  const [isBooking, setIsBooking] = useState(false);

  // ── Fetch show + seats ───────────────────────────────────────────────────────
  const { data: showData, isLoading: showLoading } = useQuery({
    queryKey: ["show", showId],
    queryFn: () => showsApi.getById(showId!),
    enabled: !!showId,
    staleTime: 0, // always fresh — seat availability changes
  });

  const {
    data: seatData,
    isLoading: seatsLoading,
    refetch: refetchSeats,
  } = useQuery({
    queryKey: ["seats", showId],
    queryFn: () => showsApi.getSeats(showId!),
    enabled: !!showId,
    staleTime: 0,
    refetchInterval: 30_000, // poll every 30s — seats change as others book
  });

  // ── Group seats by row ───────────────────────────────────────────────────────
  const seatsByRow =
    seatData?.seats.reduce<Record<string, ShowSeat[]>>((acc, seat) => {
      if (!acc[seat.row]) acc[seat.row] = [];
      acc[seat.row].push(seat);
      return acc;
    }, {}) ?? {};

  const rows = Object.keys(seatsByRow).sort();

  // ── Selected seat details ────────────────────────────────────────────────────
  const selectedSeats =
    seatData?.seats.filter((s) => selectedSeatIds.has(s.seatId)) ?? [];
  const totalAmount = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  // ── Seat click handler ───────────────────────────────────────────────────────
  const handleSeatClick = useCallback(
    (seat: ShowSeat) => {
      if (seat.status === "booked" || seat.status === "maintenance") return;
      if (seat.status === "reserved" && !selectedSeatIds.has(seat.seatId))
        return;

      setSelectedSeatIds((prev) => {
        const next = new Set(prev);
        if (next.has(seat.seatId)) {
          next.delete(seat.seatId);
        } else {
          if (next.size >= MAX_SEATS_PER_BOOKING) {
            toast.warning(`Maximum ${MAX_SEATS_PER_BOOKING} seats per booking`);
            return prev;
          }
          next.add(seat.seatId);
        }
        return next;
      });
    },
    [selectedSeatIds],
  );

  // ── Book seats ───────────────────────────────────────────────────────────────
  const handleBook = async () => {
    if (selectedSeatIds.size === 0) {
      toast.error("Select at least one seat");
      return;
    }

    setIsBooking(true);
    try {
      const booking = await bookingsApi.create({
        showId: showId!,
        seatIds: Array.from(selectedSeatIds),
        idempotencyKey: generateIdempotencyKey(),
      });

      toast.success("Seats reserved! Complete payment within 10 minutes.");
      navigate("/booking/confirm", { state: { bookingId: booking.bookingId } });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiError>;
      const code = axiosErr.response?.data?.code;
      if (code === "SEATS_UNAVAILABLE") {
        toast.error("Some seats were just taken. Please re-select.");
        setSelectedSeatIds(new Set());
        refetchSeats();
      } else {
        toast.error(
          axiosErr.response?.data?.error ?? "Booking failed. Try again.",
        );
      }
    } finally {
      setIsBooking(false);
    }
  };

  if (showLoading || seatsLoading) return <SeatSelectionSkeleton />;

  if (!showData || !seatData)
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Show not found</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => navigate(-1)}
        >
          Go back
        </Button>
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ── Back ──────────────────────────────────────────────────────────────── */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back
      </button>

      {/* ── Show info ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{formatDate(showData.showTime)}</h1>
          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
            <span>{formatShowTime(showData.showTime)}</span>
            <span>•</span>
            <Badge variant="outline" className="text-xs">
              {showData.format}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {showData.language}
            </Badge>
            <span>•</span>
            <span>{seatData.availableSeats} seats left</span>
          </div>
        </div>
        <div className="text-right text-sm text-muted-foreground">
          <Clock className="w-4 h-4 inline mr-1" />
          Seats held for 10 min after booking
        </div>
      </div>

      <Separator />

      {/* ── Screen ────────────────────────────────────────────────────────────── */}
      <div className="text-center space-y-2">
        <div className="relative mx-auto w-3/4 h-2 bg-linear-to-r from-transparent via-foreground/30 to-transparent rounded-full" />
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Monitor className="w-3.5 h-3.5" />
          All eyes this way
        </div>
      </div>

      {/* ── Seat grid ─────────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto">
        <div className="space-y-2 min-w-max mx-auto">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-2">
              {/* Row label */}
              <span className="w-6 text-center text-xs text-muted-foreground font-medium shrink-0">
                {row}
              </span>

              {/* Seats */}
              <div className="flex gap-1.5">
                {seatsByRow[row]?.map((seat) => {
                  const isSelected = selectedSeatIds.has(seat.seatId);
                  const isBooked = seat.status === "booked";
                  const isReserved = seat.status === "reserved" && !isSelected;
                  const isMaint = seat.status === "maintenance";
                  const config = SEAT_CONFIG[seat.type];

                  return (
                    <button
                      key={seat.seatId}
                      onClick={() => handleSeatClick(seat)}
                      disabled={isBooked || isMaint || isReserved}
                      title={`${row}${seat.number} — ${config.label} — ${formatCurrency(seat.price)}`}
                      className={cn(
                        "w-8 h-8 rounded-t-lg text-xs font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-white/30",
                        isBooked || isMaint
                          ? "bg-zinc-900 border border-zinc-800 cursor-not-allowed text-zinc-700"
                          : isReserved
                            ? "bg-yellow-900/40 border border-yellow-700/40 cursor-not-allowed text-yellow-700"
                            : isSelected
                              ? `${config.selectedColor} text-white scale-110 shadow-lg`
                              : `${config.color} text-zinc-300`,
                      )}
                    >
                      {seat.number}
                    </button>
                  );
                })}
              </div>

              {/* Row label (right) */}
              <span className="w-6 text-center text-xs text-muted-foreground font-medium shrink-0">
                {row}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Legend ────────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-4 flex-wrap text-xs text-muted-foreground">
        {LEGEND.map(({ label, className }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={cn("w-4 h-4 rounded-sm", className)} />
            {label}
          </div>
        ))}
      </div>

      <Separator />

      {/* ── Pricing breakdown ─────────────────────────────────────────────────── */}
      {selectedSeats.length > 0 && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-sm">Selected Seats</h3>
          <div className="space-y-1.5">
            {selectedSeats.map((seat) => (
              <div key={seat.seatId} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {seat.row}
                  {seat.number}
                  <span className="ml-2 text-xs capitalize">({seat.type})</span>
                </span>
                <span>{formatCurrency(seat.price)}</span>
              </div>
            ))}
          </div>
          <Separator />
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatCurrency(totalAmount)}</span>
          </div>
        </div>
      )}

      {/* ── Book button ───────────────────────────────────────────────────────── */}
      <div className="sticky bottom-4">
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between shadow-lg">
          <div>
            {selectedSeats.length > 0 ? (
              <>
                <p className="font-semibold">{formatCurrency(totalAmount)}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedSeats.length} seat
                  {selectedSeats.length > 1 ? "s" : ""} selected
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Select seats to continue
              </p>
            )}
          </div>
          <Button
            onClick={handleBook}
            disabled={selectedSeatIds.size === 0 || isBooking}
            className="bg-red-500 hover:bg-red-600 min-w-32"
          >
            {isBooking ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Booking...
              </>
            ) : (
              "Proceed to Pay"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function SeatSelectionSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-16 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex gap-2">
            <Skeleton className="w-6 h-8" />
            <div className="flex gap-1.5">
              {Array.from({ length: 10 }).map((_, j) => (
                <Skeleton key={j} className="w-8 h-8 rounded-t-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
