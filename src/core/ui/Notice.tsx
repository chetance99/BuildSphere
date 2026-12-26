import type { ReactNode } from "react";
import { cn } from "@/core/lib/utils";

const TONES = {
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-amber-300 bg-amber-50 text-amber-800",
  info: "border-sky-200 bg-sky-50 text-sky-900",
} as const;

export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn("rounded-lg border px-3 py-2.5 text-sm", TONES[tone])}
    >
      {children}
    </div>
  );
}
