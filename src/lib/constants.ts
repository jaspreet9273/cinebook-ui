export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const SEAT_HOLD_MINUTES = 10;

export const MAX_SEATS_PER_BOOKING = 10;

export const RATING_COLORS = {
  U: "bg-green-500/20  text-green-400",
  UA: "bg-yellow-500/20 text-yellow-400",
  A: "bg-red-500/20    text-red-400",
  S: "bg-purple-500/20 text-purple-400",
} as const;

export const FORMAT_COLORS = {
  "2D": "bg-zinc-500/20   text-zinc-300",
  "3D": "bg-blue-500/20   text-blue-300",
  IMAX: "bg-amber-500/20  text-amber-300",
  "4DX": "bg-purple-500/20 text-purple-300",
} as const;
