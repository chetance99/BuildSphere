import { RouterProvider } from "react-router-dom";
import OfflineBanner from "../core/ui/OfflineBanner";
import { AppProviders } from "./providers";
import { router } from "./router";

export default function App() {
  return (
    <AppProviders>
      <OfflineBanner />
      <RouterProvider router={router} />
    </AppProviders>
  );
}
