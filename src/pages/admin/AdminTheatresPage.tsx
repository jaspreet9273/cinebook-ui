import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import type {
  UseFormRegister,
  UseFormGetValues,
  UseFormSetValue,
  Control,
  FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Trash2,
  Loader2,
  Building2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { AxiosError } from "axios";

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

import { theatresApi } from "@/api";
import type { ApiError } from "@/types";
import type { ShowFormat } from "@/types";

interface ScreenSectionProps {
  si: number;
  expanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  canRemove: boolean;
  register: UseFormRegister<TheatreFormValues>;
  control: Control<TheatreFormValues>;
  setValue: UseFormSetValue<TheatreFormValues>;
  getValues: UseFormGetValues<TheatreFormValues>;
  errors: FieldErrors<TheatreFormValues>;
}

const rowSchema = z.object({
  row: z.string().min(1, "Row label required").max(2),
  count: z.coerce.number().min(1).max(30),
  type: z.enum(["standard", "premium", "recliner", "couple"]),
});

const screenSchema = z.object({
  name: z.string().min(1, "Screen name required"),
  totalSeats: z.coerce.number().min(1),
  formats: z.string().min(1, "At least one format required"),
  rows: z.array(rowSchema).min(1, "At least one row required"),
});

const theatreSchema = z.object({
  name: z.string().min(1, "Name required"),
  city: z.string().min(1, "City required"),
  address: z.string().min(1, "Address required"),
  pincode: z.string().regex(/^\d{6}$/, "Must be 6 digits"),
  amenities: z.string().optional(),
  screens: z.array(screenSchema).min(1, "At least one screen required"),
});

type TheatreFormValues = z.infer<typeof theatreSchema>;

const SEAT_TYPES = ["standard", "premium", "recliner", "couple"] as const;
const FORMATS = ["2D", "3D", "IMAX", "4DX"];

// ─── Theatre Form ─────────────────────────────────────────────────────────────
function TheatreForm({
  onSubmit,
  isPending,
  onCancel,
}: {
  onSubmit: (data: TheatreFormValues) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const [expandedScreens, setExpandedScreens] = useState<Set<number>>(
    new Set([0]),
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TheatreFormValues>({
    resolver: zodResolver(theatreSchema),
    defaultValues: {
      screens: [
        {
          name: "Screen 1",
          totalSeats: 30,
          formats: "2D",
          rows: [{ row: "A", count: 10, type: "standard" }],
        },
      ],
    },
  });

  const {
    fields: screenFields,
    append: appendScreen,
    remove: removeScreen,
  } = useFieldArray({
    control,
    name: "screens",
  });

  const toggleScreen = (i: number) => {
    setExpandedScreens((prev) => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
      }
      return next;
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* ── Theatre info ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <Label>Theatre Name</Label>
          <Input placeholder="PVR Cinemas — Sector 17" {...register("name")} />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>City</Label>
          <Input placeholder="Chandigarh" {...register("city")} />
          {errors.city && (
            <p className="text-xs text-destructive">{errors.city.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Pincode</Label>
          <Input placeholder="160017" maxLength={6} {...register("pincode")} />
          {errors.pincode && (
            <p className="text-xs text-destructive">{errors.pincode.message}</p>
          )}
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label>Address</Label>
          <Input
            placeholder="SCO 189-190, Sector 17C"
            {...register("address")}
          />
          {errors.address && (
            <p className="text-xs text-destructive">{errors.address.message}</p>
          )}
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label>
            Amenities{" "}
            <span className="text-muted-foreground text-xs">
              (comma separated, optional)
            </span>
          </Label>
          <Input
            placeholder="Parking, Food Court, Wheelchair Access"
            {...register("amenities")}
          />
        </div>
      </div>

      <Separator />

      {/* ── Screens ───────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-base">Screens</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const i = screenFields.length;
              appendScreen({
                name: `Screen ${i + 1}`,
                totalSeats: 30,
                formats: "2D",
                rows: [{ row: "A", count: 10, type: "standard" }],
              });
              setExpandedScreens((prev) => new Set([...prev, i]));
            }}
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add Screen
          </Button>
        </div>

        {screenFields.map((screen, si) => (
          <ScreenSection
            key={screen.id}
            si={si}
            expanded={expandedScreens.has(si)}
            onToggle={() => toggleScreen(si)}
            onRemove={() => removeScreen(si)}
            canRemove={screenFields.length > 1}
            register={register}
            control={control}
            setValue={setValue}
            getValues={getValues}
            errors={errors}
          />
        ))}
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
            "Save Theatre"
          )}
        </Button>
      </div>
    </form>
  );
}

// ─── Screen Section ───────────────────────────────────────────────────────────
function ScreenSection({
  si,
  expanded,
  onToggle,
  onRemove,
  canRemove,
  register,
  control,
  setValue,
  getValues,
}: ScreenSectionProps) {
  const {
    fields: rowFields,
    append: appendRow,
    remove: removeRow,
  } = useFieldArray({
    control,
    name: `screens.${si}.rows`,
  });

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      {/* Screen header */}
      <div className="flex items-center justify-between px-4 py-3 bg-muted/30">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-sm font-medium flex-1 text-left"
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
          Screen {si + 1}
        </button>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-red-400 hover:text-red-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Screen Name</Label>
              <Input
                placeholder="Audi 1 — IMAX"
                {...register(`screens.${si}.name`)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Total Seats</Label>
              <Input type="number" {...register(`screens.${si}.totalSeats`)} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>
                Formats{" "}
                <span className="text-muted-foreground text-xs">
                  (comma separated)
                </span>
              </Label>
              <Input
                placeholder="2D, 3D, IMAX"
                {...register(`screens.${si}.formats`)}
              />
              <div className="flex gap-1 flex-wrap mt-1">
                {FORMATS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      const current = (getValues(`screens.${si}.formats`) ?? "")
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter(Boolean);
                      if (!current.includes(f))
                        setValue(
                          `screens.${si}.formats`,
                          [...current, f].join(", "),
                        );
                    }}
                    className="text-xs px-2 py-0.5 rounded border border-border hover:border-foreground/30 transition-colors"
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Rows */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Seat Rows</Label>
              <button
                type="button"
                onClick={() =>
                  appendRow({
                    row: String.fromCharCode(65 + rowFields.length),
                    count: 10,
                    type: "standard",
                  })
                }
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" /> Add Row
              </button>
            </div>

            <div className="space-y-2">
              {rowFields.map((row, ri) => (
                <div key={row.id} className="flex items-center gap-2">
                  <Input
                    className="w-14 text-center"
                    placeholder="A"
                    maxLength={2}
                    {...register(`screens.${si}.rows.${ri}.row`)}
                  />
                  <Input
                    type="number"
                    className="w-20"
                    placeholder="10"
                    {...register(`screens.${si}.rows.${ri}.count`)}
                  />
                  <Select
                    defaultValue="standard"
                    onValueChange={(v) =>
                      setValue(
                        `screens.${si}.rows.${ri}.type`,
                        v as "standard" | "premium" | "recliner" | "couple",
                      )
                    }
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEAT_TYPES.map((t) => (
                        <SelectItem key={t} value={t} className="capitalize">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {rowFields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(ri)}
                      className="text-red-400 hover:text-red-300 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Row label · Seat count · Seat type
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function AdminTheatresPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [city, setCity] = useState("Chandigarh");

  const { data: theatres, isLoading } = useQuery({
    queryKey: ["admin-theatres", city],
    queryFn: () => theatresApi.listByCity(city),
    staleTime: 1000 * 60 * 5,
  });

  const formToApi = (values: TheatreFormValues) => ({
    name: values.name,
    city: values.city,
    address: values.address,
    pincode: values.pincode,
    amenities: values.amenities
      ? values.amenities
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    screens: values.screens.map((s) => ({
      name: s.name,
      totalSeats: s.totalSeats,
      formats: s.formats
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean) as ShowFormat[],
      rows: s.rows,
    })),
  });

  const createMutation = useMutation({
    mutationFn: (values: TheatreFormValues) =>
      theatresApi.create(formToApi(values)),
    onSuccess: () => {
      toast.success("Theatre created");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-theatres"] });
    },
    onError: (err: AxiosError<ApiError>) =>
      toast.error(err.response?.data?.error ?? "Failed to create theatre"),
  });

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Theatres</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {theatres?.length ?? 0} theatres in {city}
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-red-500 hover:bg-red-600 gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Theatre
        </Button>
      </div>

      {/* ── City filter ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        <Label className="shrink-0">Filter by city</Label>
        <Input
          className="max-w-48"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Chandigarh"
        />
      </div>

      {/* ── Theatre list ──────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      ) : !theatres || theatres.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No theatres in {city}</p>
          <Button
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="mt-4 bg-red-500 hover:bg-red-600"
          >
            Add Theatre
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {theatres.map((theatre) => (
            <div
              key={theatre.theatreId}
              className="bg-card border border-border rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{theatre.name}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {theatre.address}, {theatre.city}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  {theatre.theatreId}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {theatre.amenities?.map((a) => (
                  <Badge key={a} variant="outline" className="text-xs">
                    {a}
                  </Badge>
                ))}
              </div>
              <Separator />
              <div className="space-y-1.5">
                {theatre.screens?.map((screen) => (
                  <div
                    key={screen.screenId}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-muted-foreground">{screen.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {screen.totalSeats} seats
                      </span>
                      <div className="flex gap-1">
                        {screen.formats?.map((f) => (
                          <Badge
                            key={f}
                            variant="outline"
                            className="text-xs px-1.5 py-0"
                          >
                            {f}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Create dialog ─────────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Theatre</DialogTitle>
          </DialogHeader>
          <TheatreForm
            onSubmit={(d) => createMutation.mutate(d)}
            isPending={createMutation.isPending}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
