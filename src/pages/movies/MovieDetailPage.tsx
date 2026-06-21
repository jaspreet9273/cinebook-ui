import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Clock, Film, ChevronLeft, Play } from "lucide-react";
import { useState } from "react";
import { format, addDays, isSameDay } from "date-fns";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { moviesApi } from "@/api";
import { showsApi } from "@/api";
import { formatDuration, formatShowTime } from "@/lib/utils";
import { RATING_COLORS, FORMAT_COLORS } from "@/lib/constants";
import { useIsAuth } from "@/store/auth";
import { toast } from "sonner";
import type { Show } from "@/types";

function getNext7Days() {
  return Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
}

export function MovieDetailPage() {
  const { movieId } = useParams<{ movieId: string }>();
  const navigate = useNavigate();
  const isAuth = useIsAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());

  // ── Movie details ──────────────────────────────────────────────────────────
  const { data: movie, isLoading: movieLoading } = useQuery({
    queryKey: ["movie", movieId],
    queryFn: () => moviesApi.getById(movieId!),
    enabled: !!movieId,
    staleTime: 1000 * 60 * 10,
  });

  // ── Shows for this movie on selected date ──────────────────────────────────
  const { data: shows, isLoading: showsLoading } = useQuery({
    queryKey: ["shows", { movieId, date: format(selectedDate, "yyyy-MM-dd") }],
    queryFn: () =>
      showsApi.list({
        movieId: movieId!,
        date: format(selectedDate, "yyyy-MM-dd"),
      }),
    enabled: !!movieId,
    staleTime: 1000 * 60 * 2,
  });

  const handleBookShow = (show: Show) => {
    if (!isAuth) {
      toast.error("Please login to book tickets");
      navigate("/login");
      return;
    }
    navigate(`/shows/${show.showId}/seats`);
  };

  const days = getNext7Days();

  if (movieLoading) return <MovieDetailSkeleton />;

  if (!movie)
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Movie not found</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => navigate("/movies")}
        >
          Back to movies
        </Button>
      </div>
    );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* ── Back ───────────────────────────────────────────────────────────── */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back
      </button>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <div className="flex gap-8">
        {/* Poster */}
        <div className="shrink-0 w-48 aspect-2/3 rounded-xl overflow-hidden bg-muted">
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt={movie.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-zinc-800 to-zinc-900">
              <Film className="w-12 h-12 text-zinc-600" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded ${RATING_COLORS[movie.rating]}`}
              >
                {movie.rating}
              </span>
              {movie.genre.map((g) => (
                <Badge key={g} variant="outline" className="text-xs">
                  {g}
                </Badge>
              ))}
            </div>
            <h1 className="text-3xl font-bold">{movie.title}</h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {formatDuration(movie.duration)}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {format(new Date(movie.releaseDate), "dd MMM yyyy")}
              </span>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {movie.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground mb-1">Director</p>
              <p className="font-medium">{movie.director}</p>
            </div>
            <div>
              <p className="text-muted-foreground mb-1">Languages</p>
              <p className="font-medium">{movie.language.join(", ")}</p>
            </div>
            {movie.cast.length > 0 && (
              <div className="col-span-2">
                <p className="text-muted-foreground mb-1">Cast</p>
                <p className="font-medium">{movie.cast.join(", ")}</p>
              </div>
            )}
          </div>

          {movie.trailerUrl && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={movie.trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Play className="w-4 h-4 mr-2" />
                Watch Trailer
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* ── Book Tickets ───────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Book Tickets</h2>

        {/* Date picker */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            const isToday = isSameDay(day, new Date());
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`shrink-0 flex flex-col items-center px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                  isSelected
                    ? "bg-red-500 border-red-500 text-white"
                    : "border-border hover:border-foreground/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="text-xs uppercase tracking-wide">
                  {isToday ? "Today" : format(day, "EEE")}
                </span>
                <span className="font-semibold text-lg leading-tight">
                  {format(day, "d")}
                </span>
                <span className="text-xs">{format(day, "MMM")}</span>
              </button>
            );
          })}
        </div>

        {/* Shows */}
        {showsLoading ? (
          <div className="grid grid-cols-1 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : !shows || shows.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-border rounded-lg">
            <p className="font-medium">No shows available</p>
            <p className="text-sm mt-1">Try a different date</p>
          </div>
        ) : (
          <div className="space-y-3">
            {shows.map((show) => (
              <div
                key={show.showId}
                className="flex items-center justify-between p-4 border border-border rounded-lg hover:border-foreground/30 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-lg">
                      {formatShowTime(show.showTime)}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${FORMAT_COLORS[show.format]}`}
                    >
                      {show.format}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {show.language}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{show.availableSeats} seats available</span>
                    <span>•</span>
                    <span>
                      From ₹{Math.min(...Object.values(show.pricing))}
                    </span>
                  </div>
                </div>

                <Button
                  onClick={() => handleBookShow(show)}
                  disabled={show.availableSeats === 0}
                  className="bg-red-500 hover:bg-red-600 shrink-0"
                  size="sm"
                >
                  {show.availableSeats === 0 ? "Sold Out" : "Book Now"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MovieDetailSkeleton() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <Skeleton className="h-4 w-16" />
      <div className="flex gap-8">
        <Skeleton className="w-48 aspect-2/3 rounded-xl shrink-0" />
        <div className="flex-1 space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    </div>
  );
}
