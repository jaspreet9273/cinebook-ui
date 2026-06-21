import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Loader2, Calendar, Filter } from "lucide-react";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { format, addDays } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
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

import { showsApi } from "@/api";
import { moviesApi } from "@/api";
import { theatresApi } from "@/api";
import { formatShowTime, formatCurrency } from "@/lib/utils";
import { FORMAT_COLORS } from "@/lib/constants";
import type { ShowFormat, ApiError } from "@/types";

const showSchema = z.object({
  movieId: z.string().min(1, "Movie required"),
  theatreId: z.string().min(1, "Theatre required"),
  screenId: z.string().min(1, "Screen required"),
  showTime: z.string().min(1, "Show time required"),
  language: z.string().min(1, "Language required"),
  format: z.enum(["2D", "3D", "IMAX", "4DX"]),
  standard: z.coerce.number().min(1),
  premium: z.coerce.number().min(1),
  recliner: z.coerce.number().min(1),
  couple: z.coerce.number().min(1),
});

type ShowFormValues = z.infer<typeof showSchema>;

const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Malayalam"];
const FORMATS = ["2D", "3D", "IMAX", "4DX"] as const;

// ─── Show Form ────────────────────────────────────────────────────────────────
function ShowForm({
  onSubmit,
  isPending,
  onCancel,
}: {
  onSubmit: (data: ShowFormValues) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<ShowFormValues>({
    resolver: zodResolver(showSchema),
    defaultValues: {
      format: "2D",
      language: "English",
      standard: 250,
      premium: 400,
      recliner: 600,
      couple: 700,
    },
  });

  const selectedTheatreId = useWatch({
    control,
    name: "theatreId",
    defaultValue: "",
  });
  const selectedFormat = useWatch({
    control,
    name: "format",
    defaultValue: "2D",
  });
  const selectedLanguage = useWatch({
    control,
    name: "language",
    defaultValue: "English",
  });

  // ── Movies ────────────────────────────────────────────────────────────────
  const { data: moviesData } = useQuery({
    queryKey: ["admin-movies-all"],
    queryFn: () => moviesApi.list({ limit: 50 }),
    staleTime: 1000 * 60 * 5,
  });

  // ── Theatres ──────────────────────────────────────────────────────────────
  const { data: theatres } = useQuery({
    queryKey: ["admin-theatres", "Chandigarh"],
    queryFn: () => theatresApi.listByCity("Chandigarh"),
    staleTime: 1000 * 60 * 5,
  });

  const selectedTheatre = theatres?.find(
    (t) => t.theatreId === selectedTheatreId,
  );
  const screens = selectedTheatre?.screens ?? [];

  // Min datetime = now + 1 hour
  const minDateTime = format(addDays(new Date(), 0), "yyyy-MM-dd'T'HH:mm");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* ── Movie ──────────────────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <Label>Movie</Label>
        <Select onValueChange={(v) => setValue("movieId", v)}>
          <SelectTrigger>
            <SelectValue placeholder="Select a movie" />
          </SelectTrigger>
          <SelectContent>
            {moviesData?.data.map((m) => (
              <SelectItem key={m.movieId} value={m.movieId}>
                {m.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.movieId && (
          <p className="text-xs text-destructive">{errors.movieId.message}</p>
        )}
      </div>

      {/* ── Theatre ────────────────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <Label>Theatre</Label>
        <Select
          onValueChange={(v) => {
            setValue("theatreId", v);
            setValue("screenId", "");
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a theatre" />
          </SelectTrigger>
          <SelectContent>
            {theatres?.map((t) => (
              <SelectItem key={t.theatreId} value={t.theatreId}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.theatreId && (
          <p className="text-xs text-destructive">{errors.theatreId.message}</p>
        )}
      </div>

      {/* ── Screen ─────────────────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <Label>Screen</Label>
        <Select
          disabled={!selectedTheatreId}
          onValueChange={(v) => setValue("screenId", v)}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={
                selectedTheatreId ? "Select a screen" : "Select theatre first"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {screens.map((s) => (
              <SelectItem key={s.screenId} value={s.screenId}>
                {s.name} · {s.totalSeats} seats
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.screenId && (
          <p className="text-xs text-destructive">{errors.screenId.message}</p>
        )}
      </div>

      {/* ── Show time ──────────────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <Label>Show Date & Time</Label>
        <Input
          type="datetime-local"
          min={minDateTime}
          {...register("showTime")}
        />
        {errors.showTime && (
          <p className="text-xs text-destructive">{errors.showTime.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* ── Language ──────────────────────────────────────────────────── */}
        <div className="space-y-1.5">
          <Label>Language</Label>
          <Select
            value={selectedLanguage}
            onValueChange={(v) => setValue("language", v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* ── Format ────────────────────────────────────────────────────── */}
        <div className="space-y-1.5">
          <Label>Format</Label>
          <Select
            value={selectedFormat}
            onValueChange={(v) => setValue("format", v as ShowFormat)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FORMATS.map((f) => (
                <SelectItem key={f} value={f}>
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      {/* ── Pricing ────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <Label>Pricing (₹)</Label>
        <div className="grid grid-cols-2 gap-3">
          {(["standard", "premium", "recliner", "couple"] as const).map(
            (type) => (
              <div key={type} className="space-y-1.5">
                <Label className="text-xs capitalize text-muted-foreground">
                  {type}
                </Label>
                <Input type="number" min={1} {...register(type)} />
                {errors[type] && (
                  <p className="text-xs text-destructive">
                    {errors[type]?.message}
                  </p>
                )}
              </div>
            ),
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
            "Schedule Show"
          )}
        </Button>
      </div>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function AdminShowsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [filterDate, setFilterDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [filterMovie, setFilterMovie] = useState("");

  const { data: shows, isLoading } = useQuery({
    queryKey: ["admin-shows", filterDate, filterMovie],
    queryFn: () =>
      showsApi.list({
        date: filterDate || undefined,
        movieId: filterMovie || undefined,
      }),
    staleTime: 1000 * 60,
  });

  const { data: moviesData } = useQuery({
    queryKey: ["admin-movies-all"],
    queryFn: () => moviesApi.list({ limit: 50 }),
    staleTime: 1000 * 60 * 5,
  });

  const createMutation = useMutation({
    mutationFn: (values: ShowFormValues) =>
      showsApi.create({
        movieId: values.movieId,
        theatreId: values.theatreId,
        screenId: values.screenId,
        showTime: new Date(values.showTime).toISOString(),
        language: values.language,
        format: values.format,
        pricing: {
          standard: values.standard,
          premium: values.premium,
          recliner: values.recliner,
          couple: values.couple,
        },
      }),
    onSuccess: () => {
      toast.success("Show scheduled");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-shows"] });
    },
    onError: (err: AxiosError<ApiError>) => {
      const msg = err.response?.data?.error ?? "Failed to schedule show";
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (showId: string) => showsApi.deactivate(showId),
    onSuccess: () => {
      toast.success("Show deactivated");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-shows"] });
    },
    onError: (err: AxiosError<ApiError>) =>
      toast.error(err.response?.data?.error ?? "Failed to deactivate show"),
  });

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shows</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {shows?.length ?? 0} shows on{" "}
            {format(new Date(filterDate), "dd MMM yyyy")}
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-red-500 hover:bg-red-600 gap-2"
        >
          <Plus className="w-4 h-4" />
          Schedule Show
        </Button>
      </div>

      {/* ── Filters ───────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
        <Input
          type="date"
          className="w-44"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
        />
        <Select value={filterMovie} onValueChange={setFilterMovie}>
          <SelectTrigger className="w-52">
            <SelectValue placeholder="All movies" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All movies</SelectItem>
            {moviesData?.data.map((m) => (
              <SelectItem key={m.movieId} value={m.movieId}>
                {m.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* ── Shows list ────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : !shows || shows.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No shows on this date</p>
          <Button
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="mt-4 bg-red-500 hover:bg-red-600"
          >
            Schedule a Show
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {shows.map((show) => (
            <div
              key={show.showId}
              className="flex items-center gap-4 bg-card border border-border rounded-lg p-4"
            >
              <div className="shrink-0 text-center w-16">
                <p className="text-lg font-bold">
                  {formatShowTime(show.showTime)}
                </p>
              </div>

              <Separator orientation="vertical" className="h-10" />

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-medium ${FORMAT_COLORS[show.format]}`}
                  >
                    {show.format}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {show.language}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {show.availableSeats} seats left
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    From{" "}
                    {formatCurrency(Math.min(...Object.values(show.pricing)))}
                  </span>
                  <span>·</span>
                  <span className="font-mono text-xs opacity-60">
                    {show.showId}
                  </span>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 text-red-400 hover:text-red-300 hover:bg-red-500/10 shrink-0"
                onClick={() => setDeleteTarget(show.showId)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* ── Create dialog ─────────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Schedule Show</DialogTitle>
          </DialogHeader>
          <ShowForm
            onSubmit={(d) => createMutation.mutate(d)}
            isPending={createMutation.isPending}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* ── Delete confirm ────────────────────────────────────────────────── */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Show</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            This show will be deactivated and users will no longer be able to
            book tickets for it.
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
                deleteTarget && deleteMutation.mutate(deleteTarget)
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
