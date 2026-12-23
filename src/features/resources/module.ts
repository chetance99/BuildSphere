import { createElement } from "react";
import { redirect } from "react-router-dom";
import { Package } from "lucide-react";
import type { AppModule } from "../../app/moduleTypes";
import ResourcesListPage from "./pages/ResourcesListPage";

export const resourcesModule: AppModule = {
  id: "resources",
  nav: {
    label: "Resources",
    path: "/resources",
    icon: Package,
    order: 30,
  },
  routes: [
    { path: "resources", element: createElement(ResourcesListPage) },
    {
      path: "resources/:id",
      loader: ({ params }) => {
        const id = params.id ?? "";
        return redirect(id === "new" ? "/resources?new=1" : `/resources?id=${encodeURIComponent(id)}`);
      },
    },
  ],
};
