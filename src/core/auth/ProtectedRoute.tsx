import { Navigate, Outlet, useLocation } from "react-router-dom";
import { FullPageSpinner } from "../ui/FullPageSpinner";
import { useAuth } from "./useAuth";

export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageSpinner />;
  }

  if (!session) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/signin" replace state={{ from }} />;
  }

  return <Outlet />;
}
