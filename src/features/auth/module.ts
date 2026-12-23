import { createElement } from "react";
import type { AppModule } from "../../app/moduleTypes";
import SignInPage from "./pages/SignInPage";

export const authModule: AppModule = {
  id: "auth",
  routes: [],
  publicRoutes: [{ path: "signin", element: createElement(SignInPage) }],
};
