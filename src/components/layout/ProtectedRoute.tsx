import { Navigate, Outlet } from "react-router-dom";
import { useIsAuth } from "@/store/auth";

export function ProtectedRoute() {
  const isAuth = useIsAuth();
  return isAuth ? <Outlet /> : <Navigate to="/login" replace />;
}
