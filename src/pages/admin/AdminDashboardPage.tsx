import { useQuery } from "@tanstack/react-query";
import {
  Film,
  Building2,
  Calendar,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";
import { moviesApi } from "@/api";
import { theatresApi } from "@/api";
import { showsApi } from "@/api";
import { bookingsApi } from "@/api";
import { formatCurrency } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  to: string;
  color: string;
}

function StatCard({ label, value, icon, to, color }: StatCardProps) {
  return (
    <Link to={to} className="block group">
      <div className="bg-card border border-border rounded-xl p-5 hover:border-foreground/20 transition-colors">
        <div className="flex items-center justify-between">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}
          >
            {icon}
          </div>
          <TrendingUp className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
        </div>
      </div>
    </Link>
  );
}

export function AdminDashboardPage() {
  const { data: movies, isLoading: moviesLoading } = useQuery({
    queryKey: ["admin-movies-count"],
    queryFn: () => moviesApi.list({ limit: 1 }),
    staleTime: 1000 * 60 * 5,
  });

  const { data: theatres, isLoading: theatresLoading } = useQuery({
    queryKey: ["admin-theatres"],
    queryFn: () => theatresApi.listByCity("Chandigarh"),
    staleTime: 1000 * 60 * 5,
  });

  const { data: shows, isLoading: showsLoading } = useQuery({
    queryKey: ["admin-shows-count"],
    queryFn: () => showsApi.list({ limit: 1 }),
    staleTime: 1000 * 60 * 5,
  });

  const { data: bookings, isLoading: bookingsLoading } = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: () => bookingsApi.list({ limit: 50 }),
    staleTime: 1000 * 60,
  });

  const isLoading =
    moviesLoading || theatresLoading || showsLoading || bookingsLoading;

  const totalRevenue =
    bookings?.data
      .filter((b) => b.status === "confirmed")
      .reduce((sum, b) => sum + b.totalAmount, 0) ?? 0;

  const confirmedBookings =
    bookings?.data.filter((b) => b.status === "confirmed").length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your CineBook instance
        </p>
      </div>

      {/* ── Stats grid ────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            label="Total Movies"
            value={movies?.total ?? 0}
            icon={<Film className="w-5 h-5 text-blue-400" />}
            color="bg-blue-500/20"
            to="/admin/movies"
          />
          <StatCard
            label="Theatres"
            value={theatres?.length ?? 0}
            icon={<Building2 className="w-5 h-5 text-purple-400" />}
            color="bg-purple-500/20"
            to="/admin/theatres"
          />
          <StatCard
            label="Active Shows"
            value={shows?.length ?? 0}
            icon={<Calendar className="w-5 h-5 text-amber-400" />}
            color="bg-amber-500/20"
            to="/admin/shows"
          />
          <StatCard
            label="Confirmed Bookings"
            value={confirmedBookings}
            icon={<Ticket className="w-5 h-5 text-green-400" />}
            color="bg-green-500/20"
            to="/admin/shows"
          />
          <StatCard
            label="Revenue (recent)"
            value={formatCurrency(totalRevenue)}
            icon={<TrendingUp className="w-5 h-5 text-red-400" />}
            color="bg-red-500/20"
            to="/admin/shows"
          />
          <StatCard
            label="Total Users"
            value="—"
            icon={<Users className="w-5 h-5 text-cyan-400" />}
            color="bg-cyan-500/20"
            to="/admin"
          />
        </div>
      )}

      {/* ── Quick links ───────────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <h2 className="font-semibold text-sm">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            to="/admin/movies"
            className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-foreground/20 transition-colors text-sm"
          >
            <Film className="w-4 h-4 text-blue-400" />
            Add Movie
          </Link>
          <Link
            to="/admin/theatres"
            className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-foreground/20 transition-colors text-sm"
          >
            <Building2 className="w-4 h-4 text-purple-400" />
            Add Theatre
          </Link>
          <Link
            to="/admin/shows"
            className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-foreground/20 transition-colors text-sm"
          >
            <Calendar className="w-4 h-4 text-amber-400" />
            Schedule Show
          </Link>
        </div>
      </div>
    </div>
  );
}
