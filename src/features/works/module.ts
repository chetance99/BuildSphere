import { createElement } from "react";
import { redirect } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import type { AppModule } from "../../app/moduleTypes";
import WorkFormPage from "./pages/WorkFormPage";
import WorksListPage from "./pages/WorksListPage";

export const worksModule: AppModule = {
  id: "works",
  nav: {
    label: "Works",
    path: "/works",
    icon: ClipboardList,
    order: 20,
  },
  routes: [
    { path: "works", element: createElement(WorksListPage) },
    { path: "works/:id", element: createElement(WorkFormPage) },
    { path: "worklist", loader: () => redirect("/works") },
    {
      path: "workdetails/:id",
      loader: ({ params }) => redirect(`/works/${params.id ?? ""}`),
    },
  ],
};
