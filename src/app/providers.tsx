import type { ReactNode } from "react";
import { AuthProvider } from "../core/auth/AuthProvider";
import { ErrorBoundary } from "../core/errors/ErrorBoundary";
import { TooltipProvider } from "../core/ui/primitives/tooltip";
import { ToastProvider } from "../core/ui/toaster/ToastProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <TooltipProvider>
          <ToastProvider>{children}</ToastProvider>
        </TooltipProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
