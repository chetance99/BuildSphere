import { Navigate, createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "../core/auth/ProtectedRoute";
import { PublicOnlyRoute } from "../core/auth/PublicOnlyRoute";
import NotFoundPage from "../NotFoundPage";
import { AppLayout } from "./AppLayout";
import { modules } from "./modules";
import { RouteErrorPage } from "./RouteErrorPage";

const protectedRoutes = modules.flatMap((module) => module.routes);
const publicRoutes = modules.flatMap((module) => module.publicRoutes ?? []);

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    errorElement: <RouteErrorPage />,
    children: publicRoutes,
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppLayout />,
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          ...protectedRoutes,
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
