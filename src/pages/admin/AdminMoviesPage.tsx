import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Loader2, Film } from "lucide-react";
import { toast } from "sonner";
import { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { moviesApi } from "@/api";
import { formatDuration, formatDate, cn } from "@/lib/utils";
import { RATING_COLORS } from "@/lib/constants";
import type { Movie, ApiError } from "@/types";

// ─── Schema ───────────────────────────────────────────────────────────────────
const movieSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().min(1, "Description required").max(2000),
  genre: z.string().min(1, "At least one genre required"),
  language: z.string().min(1, "At least one language required"),
  duration: z.coerce.number().min(1).max(600),
  rating: z.enum(["U", "UA", "A", "S"]),
  director: z.string().min(1, "Director required"),
  releaseDate: z.string().min(1, "Release date required"),
  posterUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  trailerUrl: z
    .string()
    .url("Must be a valid URL")
    .optional()
    .or(z.literal("")),
  cast: z.string().optional(),
});

type MovieFormValues = z.infer<typeof movieSchema>;

const GENRE_OPTIONS = [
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
const LANGUAGE_OPTIONS = ["English", "Hindi", "Telugu", "Tamil", "Malayalam"];
const RATING_OPTIONS = ["U", "UA", "A", "S"] as const;

// ─── Movie Form ───────────────────────────────────────────────────────────────
function MovieForm({
  defaultValues,
  onSubmit,
  isPending,
  onCancel,
}: {
  defaultValues?: Partial<MovieFormValues>;
  onSubmit: (data: MovieFormValues) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<MovieFormValues>({
    resolver: zodResolver(movieSchema),
    defaultValues: defaultValues ?? { rating: "UA", duration: 120 },
  });

  const rating = useWatch({
    control,
    name: "rating",
    defaultValue: defaultValues?.rating ?? "UA",
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {/* Title */}
        <div className="col-span-2 space-y-1.5">
          <Label>Title</Label>
          <Input placeholder="Inception" {...register("title")} />
          {errors.title && (
            <p className="text-xs text-destructive">{errors.title.message}</p>
          )}
        </div>

        {/* Description */}
        <div className="col-span-2 space-y-1.5">
          <Label>Description</Label>
          <textarea
            className="w-full min-h-20 px-3 py-2 text-sm rounded-md border border-input bg-background resize-none focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Movie description..."
            {...register("description")}
          />
          {errors.description && (
            <p className="text-xs text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Director */}
        <div className="space-y-1.5">
          <Label>Director</Label>
          <Input placeholder="Christopher Nolan" {...register("director")} />
          {errors.director && (
            <p className="text-xs text-destructive">
              {errors.director.message}
            </p>
          )}
        </div>

        {/* Duration */}
        <div className="space-y-1.5">
          <Label>Duration (minutes)</Label>
          <Input type="number" placeholder="148" {...register("duration")} />
          {errors.duration && (
            <p className="text-xs text-destructive">
              {errors.duration.message}
            </p>
          )}
        </div>

        {/* Rating */}
        <div className="space-y-1.5">
          <Label>Rating</Label>
          <Select
            value={rating}
            onValueChange={(v) =>
              setValue("rating", v as "U" | "UA" | "A" | "S")
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select rating" />
            </SelectTrigger>
            <SelectContent>
              {RATING_OPTIONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Release date */}
        <div className="space-y-1.5">
          <Label>Release Date</Label>
          <Input type="date" {...register("releaseDate")} />
          {errors.releaseDate && (
            <p className="text-xs text-destructive">
              {errors.releaseDate.message}
            </p>
          )}
        </div>

        {/* Genre — comma separated */}
        <div className="col-span-2 space-y-1.5">
          <Label>
            Genres{" "}
            <span className="text-muted-foreground text-xs">
              (comma separated)
            </span>
          </Label>
          <Input
            placeholder="Sci-Fi, Thriller, Action"
            {...register("genre")}
          />
          {errors.genre && (
            <p className="text-xs text-destructive">{errors.genre.message}</p>
          )}
          <div className="flex flex-wrap gap-1 mt-1">
            {GENRE_OPTIONS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  const current = (getValues("genre") ?? "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!current.includes(g))
                    setValue("genre", [...current, g].join(", "));
                }}
                className="text-xs px-2 py-0.5 rounded border border-border hover:border-foreground/30 transition-colors"
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Language — comma separated */}
        <div className="col-span-2 space-y-1.5">
          <Label>
            Languages{" "}
            <span className="text-muted-foreground text-xs">
              (comma separated)
            </span>
          </Label>
          <Input placeholder="English, Hindi" {...register("language")} />
          {errors.language && (
            <p className="text-xs text-destructive">
              {errors.language.message}
            </p>
          )}
          <div className="flex flex-wrap gap-1 mt-1">
            {LANGUAGE_OPTIONS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  const current = (getValues("language") ?? "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!current.includes(l))
                    setValue("language", [...current, l].join(", "));
                }}
                className="text-xs px-2 py-0.5 rounded border border-border hover:border-foreground/30 transition-colors"
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Cast */}
        <div className="col-span-2 space-y-1.5">
          <Label>
            Cast{" "}
            <span className="text-muted-foreground text-xs">
              (comma separated, optional)
            </span>
          </Label>
          <Input
            placeholder="Leonardo DiCaprio, Joseph Gordon-Levitt"
            {...register("cast")}
          />
        </div>

        {/* Poster URL */}
        <div className="space-y-1.5">
          <Label>
            Poster URL{" "}
            <span className="text-muted-foreground text-xs">(optional)</span>
          </Label>
          <Input placeholder="https://..." {...register("posterUrl")} />
          {errors.posterUrl && (
            <p className="text-xs text-destructive">
              {errors.posterUrl.message}
            </p>
          )}
        </div>

        {/* Trailer URL */}
        <div className="space-y-1.5">
          <Label>
            Trailer URL{" "}
            <span className="text-muted-foreground text-xs">(optional)</span>
          </Label>
          <Input
            placeholder="https://youtube.com/..."
            {...register("trailerUrl")}
          />
          {errors.trailerUrl && (
            <p className="text-xs text-destructive">
              {errors.trailerUrl.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="flex-1 bg-red-500 hover:bg-red-600"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
            </>
          ) : (
            "Save Movie"
          )}
        </Button>
      </div>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function AdminMoviesPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Movie | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Movie | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-movies", page],
    queryFn: () => moviesApi.list({ page, limit: 10 }),
    staleTime: 1000 * 60,
  });

  // ── Helpers to parse form → API shape ──────────────────────────────────────
  const formToApi = (values: MovieFormValues) => ({
    ...values,
    genre: values.genre
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    language: values.language
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    cast: values.cast
      ? values.cast
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    posterUrl: values.posterUrl || undefined,
    trailerUrl: values.trailerUrl || undefined,
  });

  const apiToForm = (movie: Movie): Partial<MovieFormValues> => ({
    title: movie.title,
    description: movie.description,
    genre: movie.genre.join(", "),
    language: movie.language.join(", "),
    duration: movie.duration,
    rating: movie.rating,
    director: movie.director,
    releaseDate: movie.releaseDate.slice(0, 10),
    posterUrl: movie.posterUrl ?? "",
    trailerUrl: movie.trailerUrl ?? "",
    cast: movie.cast?.join(", ") ?? "",
  });

  const createMutation = useMutation({
    mutationFn: (values: MovieFormValues) =>
      moviesApi.create(formToApi(values)),
    onSuccess: () => {
      toast.success("Movie created");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
    },
    onError: (err: AxiosError<ApiError>) =>
      toast.error(err.response?.data?.error ?? "Failed to create movie"),
  });

  const updateMutation = useMutation({
    mutationFn: (values: MovieFormValues) =>
      moviesApi.update(editTarget!.movieId, formToApi(values)),
    onSuccess: () => {
      toast.success("Movie updated");
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
    },
    onError: (err: AxiosError<ApiError>) =>
      toast.error(err.response?.data?.error ?? "Failed to update movie"),
  });

  const deleteMutation = useMutation({
    mutationFn: (movieId: string) => moviesApi.deactivate(movieId),
    onSuccess: () => {
      toast.success("Movie deactivated");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
    },
    onError: (err: AxiosError<ApiError>) =>
      toast.error(err.response?.data?.error ?? "Failed to deactivate movie"),
  });

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Movies</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {data?.total ?? 0} movies in catalogue
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-red-500 hover:bg-red-600 gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Movie
        </Button>
      </div>

      {/* ── Movie list ────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Film className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No movies yet</p>
          <Button
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="mt-4 bg-red-500 hover:bg-red-600"
          >
            Add your first movie
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {data?.data.map((movie) => (
            <div
              key={movie.movieId}
              className="flex items-center gap-4 bg-card border border-border rounded-lg p-4"
            >
              {/* Poster thumbnail */}
              <div className="w-12 h-16 rounded bg-muted shrink-0 overflow-hidden">
                {movie.posterUrl ? (
                  <img
                    src={movie.posterUrl}
                    alt={movie.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Film className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium truncate">{movie.title}</p>
                  <span
                    className={cn(
                      "text-xs px-1.5 py-0.5 rounded font-bold shrink-0",
                      RATING_COLORS[movie.rating],
                    )}
                  >
                    {movie.rating}
                  </span>
                  {!movie.isActive && (
                    <Badge
                      variant="outline"
                      className="text-xs text-red-400 border-red-500/30 shrink-0"
                    >
                      Inactive
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                  <span>{formatDuration(movie.duration)}</span>
                  <span>·</span>
                  <span>{movie.genre.slice(0, 2).join(", ")}</span>
                  <span>·</span>
                  <span>{formatDate(movie.releaseDate)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8"
                  onClick={() => setEditTarget(movie)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  onClick={() => setDeleteTarget(movie)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────────── */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Page {page} of {data.pages}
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
              disabled={page === data.pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* ── Create dialog ─────────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Movie</DialogTitle>
          </DialogHeader>
          <MovieForm
            onSubmit={(d) => createMutation.mutate(d)}
            isPending={createMutation.isPending}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit dialog ───────────────────────────────────────────────────── */}
      <Dialog open={!!editTarget} onOpenChange={() => setEditTarget(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Movie</DialogTitle>
          </DialogHeader>
          {editTarget && (
            <MovieForm
              defaultValues={apiToForm(editTarget)}
              onSubmit={(d) => updateMutation.mutate(d)}
              isPending={updateMutation.isPending}
              onCancel={() => setEditTarget(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete confirm dialog ─────────────────────────────────────────── */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Movie</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Are you sure you want to deactivate{" "}
            <span className="font-medium text-foreground">
              {deleteTarget?.title}
            </span>
            ? It will no longer appear in listings.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={deleteMutation.isPending}
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget.movieId)
              }
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                  Deactivating...
                </>
              ) : (
                "Deactivate"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
