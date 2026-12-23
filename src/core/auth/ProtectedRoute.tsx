import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Box, Spinner } from "@chakra-ui/react";
import { useAuth } from "./useAuth";

export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Spinner size="lg" />
      </Box>
    );
  }

  if (!session) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/signin" replace state={{ from }} />;
  }

  return <Outlet />;
}
