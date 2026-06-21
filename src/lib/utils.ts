import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import type { BookingStatus, PaymentStatus, SeatType } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Date ─────────────────────────────────────────────────────────────────────
export function formatDate(date: string | Date): string {
  return format(new Date(date), "dd MMM yyyy");
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), "dd MMM yyyy, hh:mm a");
}

export function formatShowTime(date: string | Date): string {
  return format(new Date(date), "hh:mm a");
}

export function formatRelative(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ─── Currency ─────────────────────────────────────────────────────────────────
export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── Seat ─────────────────────────────────────────────────────────────────────
export function getSeatTypeColor(type: SeatType): string {
  return {
    standard: "bg-blue-600",
    premium: "bg-purple-600",
    recliner: "bg-amber-600",
    couple: "bg-rose-600",
  }[type];
}

export function getSeatTypeLabel(type: SeatType): string {
  return {
    standard: "Standard",
    premium: "Premium",
    recliner: "Recliner",
    couple: "Couple",
  }[type];
}

// ─── Status badges ────────────────────────────────────────────────────────────
export function getBookingStatusColor(status: BookingStatus): string {
  return {
    pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    payment_processing: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    confirmed: "bg-green-500/20 text-green-400 border-green-500/30",
    cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
    expired: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
    refunded: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  }[status];
}

export function getPaymentStatusColor(status: PaymentStatus): string {
  return {
    initiated: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
    pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    success: "bg-green-500/20 text-green-400 border-green-500/30",
    failed: "bg-red-500/20 text-red-400 border-red-500/30",
    refunded: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    refund_pending: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  }[status];
}

// ─── Misc ─────────────────────────────────────────────────────────────────────
export function generateIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function truncate(str: string, maxLength: number): string {
  return str.length > maxLength ? `${str.slice(0, maxLength)}...` : str;
}
