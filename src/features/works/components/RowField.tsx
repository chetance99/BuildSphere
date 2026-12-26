import type { ReactNode } from "react";
import { cn } from "../../../core/lib/utils";

interface RowFieldProps {
  /** Shown above the control on phones; desktop rows have a column header instead. */
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

export function RowField({ label, error, className, children }: RowFieldProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-xs text-muted-foreground lg:hidden" aria-hidden="true">
        {label}
      </span>
      {children}
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}
