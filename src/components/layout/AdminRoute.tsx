import { Navigate, Outlet } from "react-router-dom";
import { useIsAuth, useIsAdmin } from "@/store/auth";

export function AdminRoute() {
  const isAuth = useIsAuth();
  const isAdmin = useIsAdmin();

  if (!isAuth) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
