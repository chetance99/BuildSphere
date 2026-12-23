import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Box, Spinner } from "@chakra-ui/react";
import { useAuth } from "./useAuth";

interface PublicLocationState {
  from?: string;
}

export function PublicOnlyRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Spinner size="lg" />
      </Box>
    );
  }

  if (session) {
    const state = location.state as PublicLocationState | null;
    const from = state?.from;
    const target =
      from &&
      from.startsWith("/") &&
      !from.startsWith("//") &&
      !from.startsWith("/signin")
        ? from
        : "/dashboard";
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
