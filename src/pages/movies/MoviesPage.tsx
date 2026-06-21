import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, X, SlidersHorizontal } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { MovieCard } from "@/components/movies/MovieCard";
import { moviesApi } from "@/api";
import { useDebounce } from "@/hooks";

const GENRES = [
  "Action",
  "Sci-Fi",
  "Thriller",
  "Drama",
  "Comedy",
  "Horror",
  "Romance",
  "Adventure",
  "Mythology",
];
const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Malayalam"];
const LIMIT = 12;

interface Filters {
  search: string;
  genre: string;
  language: string;
  page: number;
}

export function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<Filters>(() => ({
    search: searchParams.get("search") ?? "",
    genre: searchParams.get("genre") ?? "",
    language: searchParams.get("language") ?? "",
    page: Number(searchParams.get("page") ?? 1),
  }));

  const debouncedSearch = useDebounce(filters.search, 400);
  const isMounted = useRef(false);

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    const params: Record<string, string> = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (filters.genre) params.genre = filters.genre;
    if (filters.language) params.language = filters.language;
    if (filters.page > 1) params.page = String(filters.page);
    setSearchParams(params, { replace: true });
  }, [
    debouncedSearch,
    filters.genre,
    filters.language,
    filters.page,
    setSearchParams,
  ]);

  const handleSearch = useCallback((val: string) => {
    setFilters((f) => ({ ...f, search: val, page: 1 }));
  }, []);

  const toggleGenre = useCallback((g: string) => {
    setFilters((f) => ({ ...f, genre: f.genre === g ? "" : g, page: 1 }));
  }, []);

  const toggleLanguage = useCallback((l: string) => {
    setFilters((f) => ({ ...f, language: f.language === l ? "" : l, page: 1 }));
  }, []);

  const setPage = useCallback((p: number) => {
    setFilters((f) => ({ ...f, page: p }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ search: "", genre: "", language: "", page: 1 });
  }, []);

  const hasFilters = debouncedSearch || filters.genre || filters.language;

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: [
      "movies",
      {
        search: debouncedSearch,
        genre: filters.genre,
        language: filters.language,
        page: filters.page,
      },
    ],
    queryFn: () =>
      moviesApi.list({
        search: debouncedSearch,
        genre: filters.genre,
        language: filters.language,
        page: filters.page,
        limit: LIMIT,
      }),
    staleTime: 1000 * 60 * 2,
  });

  const totalResults = data?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Now Showing</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading
              ? "Loading..."
              : `${totalResults} movie${totalResults !== 1 ? "s" : ""} available`}
          </p>
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            Clear filters
          </Button>
        )}
      </div>

      {/* ── Search ─────────────────────────────────────────────────────────── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by title or description..."
          value={filters.search}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-9 pr-9"
        />
        {filters.search && (
          <button
            onClick={() => handleSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ── Filters ────────────────────────────────────────────────────────── */}
      <div className="space-y-3 bg-card border border-border rounded-lg p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </div>
        <Separator />
        <div className="space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">
              Genre
            </p>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <Badge
                  key={g}
                  variant={filters.genre === g ? "default" : "outline"}
                  className="cursor-pointer select-none transition-colors"
                  onClick={() => toggleGenre(g)}
                >
                  {g}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">
              Language
            </p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <Badge
                  key={l}
                  variant={filters.language === l ? "default" : "outline"}
                  className="cursor-pointer select-none transition-colors"
                  onClick={() => toggleLanguage(l)}
                >
                  {l}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Results ────────────────────────────────────────────────────────── */}
      <div
        className={
          isFetching && !isLoading ? "opacity-60 transition-opacity" : ""
        }
      >
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: LIMIT }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-2/3 rounded-lg w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-20 space-y-3">
            <p className="text-muted-foreground">Failed to load movies</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          </div>
        ) : data?.data.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground space-y-2">
            <p className="text-lg font-medium">No movies found</p>
            <p className="text-sm">Try adjusting your search or filters</p>
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-2"
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {data?.data.map((movie) => (
              <MovieCard key={movie.movieId} movie={movie} />
            ))}
          </div>
        )}
      </div>

      {/* ── Pagination ─────────────────────────────────────────────────────── */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Showing {(filters.page - 1) * LIMIT + 1}–
            {Math.min(filters.page * LIMIT, totalResults)} of {totalResults}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page === 1 || isFetching}
              onClick={() => setPage(filters.page - 1)}
            >
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(data.pages, 5) }, (_, i) => {
                const p =
                  filters.page <= 3
                    ? i + 1
                    : filters.page >= data.pages - 2
                      ? data.pages - 4 + i
                      : filters.page - 2 + i;
                return (
                  <Button
                    key={p}
                    variant={p === filters.page ? "default" : "outline"}
                    size="sm"
                    className="w-8 h-8 p-0"
                    onClick={() => setPage(p)}
                    disabled={isFetching}
                  >
                    {p}
                  </Button>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page === data.pages || isFetching}
              onClick={() => setPage(filters.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
