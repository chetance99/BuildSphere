import type { ReactNode } from "react";
import { ChakraProvider, createSystem, defaultConfig } from "@chakra-ui/react";
import { AuthProvider } from "../core/auth/AuthProvider";
import { ErrorBoundary } from "../core/errors/ErrorBoundary";
import { TooltipProvider } from "../core/ui/primitives/tooltip";
import { ToastProvider } from "../core/ui/toaster/ToastProvider";

const system = createSystem(defaultConfig);

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={system}>
      <ErrorBoundary>
        <AuthProvider>
          <TooltipProvider>
            <ToastProvider>{children}</ToastProvider>
          </TooltipProvider>
        </AuthProvider>
      </ErrorBoundary>
    </ChakraProvider>
  );
}
