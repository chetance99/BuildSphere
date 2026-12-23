import { createContext } from "react";

export type ToastStatus = "success" | "error" | "warning" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  status?: ToastStatus;
  duration?: number;
}

export type ToastContextValue = (input: ToastInput) => void;

export const ToastContext = createContext<ToastContextValue | undefined>(undefined);
