import { Link } from "react-router-dom";
import { Clock, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDuration } from "@/lib/utils";
import { RATING_COLORS } from "@/lib/constants";
import type { Movie } from "@/types";

interface Props {
  movie: Movie;
}

export function MovieCard({ movie }: Props) {
  return (
    <Link to={`/movies/${movie.movieId}`} className="group block">
      <div className="space-y-2">
        {/* Poster */}
        <div className="relative aspect-2/3 rounded-lg overflow-hidden bg-muted">
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt={movie.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-zinc-800 to-zinc-900">
              <div className="text-center px-4">
                <Star className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="text-xs text-zinc-500 font-medium leading-tight line-clamp-3">
                  {movie.title}
                </p>
              </div>
            </div>
          )}

          {/* Rating badge */}
          <div className="absolute top-2 left-2">
            <span
              className={`text-xs font-bold px-1.5 py-0.5 rounded ${RATING_COLORS[movie.rating]}`}
            >
              {movie.rating}
            </span>
          </div>

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
        </div>

        {/* Info */}
        <div className="space-y-1">
          <h3 className="font-medium text-sm leading-tight line-clamp-1 group-hover:text-red-400 transition-colors">
            {movie.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(movie.duration)}
            </span>
            <span>•</span>
            <span className="line-clamp-1">
              {movie.genre.slice(0, 2).join(", ")}
            </span>
          </div>
          <div className="flex gap-1 flex-wrap">
            {movie.language.slice(0, 2).map((l) => (
              <Badge
                key={l}
                variant="outline"
                className="text-xs px-1.5 py-0 h-5"
              >
                {l}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
