import { createElement } from "react";
import { LayoutDashboard } from "lucide-react";
import type { AppModule } from "../../app/moduleTypes";
import DashboardPage from "./pages/DashboardPage";

export const dashboardModule: AppModule = {
  id: "dashboard",
  nav: {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    order: 10,
  },
  routes: [{ path: "dashboard", element: createElement(DashboardPage) }],
};
