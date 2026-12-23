import { createElement } from "react";
import { Building2 } from "lucide-react";
import type { AppModule } from "../../app/moduleTypes";
import SitesPage from "./pages/SitesPage";

export const sitesModule: AppModule = {
  id: "sites",
  nav: {
    label: "Sites",
    path: "/sites",
    icon: Building2,
    order: 40,
  },
  routes: [{ path: "sites", element: createElement(SitesPage) }],
};
