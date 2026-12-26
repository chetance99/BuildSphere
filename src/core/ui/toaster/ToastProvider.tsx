import { useCallback, type ReactNode } from "react";
import { toast as sonner } from "sonner";
import { useIsMobile } from "../../hooks/use-mobile";
import { Toaster } from "../primitives/sonner";
import { ToastContext, type ToastInput } from "./toastContext";

export function ToastProvider({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();

  const toast = useCallback((input: ToastInput) => {
    sonner[input.status ?? "info"](input.title, {
      description: input.description,
      duration: input.duration ?? 4000,
    });
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Toaster
        position={isMobile ? "bottom-center" : "top-right"}
        mobileOffset={{ bottom: 84 }}
        visibleToasts={4}
        richColors
        closeButton
      />
    </ToastContext.Provider>
  );
}
