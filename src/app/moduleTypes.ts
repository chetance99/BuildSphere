import type { LucideIcon } from "lucide-react";
import type { RouteObject } from "react-router-dom";

export interface AppModule {
  id: string;
  nav?: {
    label: string;
    path: string;
    icon: LucideIcon;
    order: number;
  };
  routes: RouteObject[];
  publicRoutes?: RouteObject[];
}
