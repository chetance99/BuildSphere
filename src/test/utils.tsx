/* eslint-disable react-refresh/only-export-components */
import type { ReactElement, ReactNode } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { ChakraProvider, createSystem, defaultConfig } from "@chakra-ui/react";
import { TooltipProvider } from "../core/ui/primitives/tooltip";

const system = createSystem(defaultConfig);

function AllProviders({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={system}>
      <TooltipProvider>{children}</TooltipProvider>
    </ChakraProvider>
  );
}

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  return render(ui, { wrapper: AllProviders, ...options });
}
