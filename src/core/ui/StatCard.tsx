import type { ReactNode } from "react";
import { cn } from "@/core/lib/utils";
import { Card } from "./primitives/card";
import { Skeleton } from "./primitives/skeleton";

interface StatCardProps {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "danger" | "success" | "warning";
  loading?: boolean;
}

const TONES = {
  default: { card: "", icon: "bg-accent text-accent-foreground", value: "" },
  danger: {
    card: "bg-red-50 ring-red-200",
    icon: "bg-red-100 text-destructive",
    value: "text-destructive",
  },
  success: { card: "", icon: "bg-green-100 text-success", value: "text-success" },
  warning: {
    card: "bg-amber-50 ring-amber-200",
    icon: "bg-amber-100 text-warning",
    value: "text-warning",
  },
} as const;

export function StatCard({ label, value, helper, icon, tone = "default", loading }: StatCardProps) {
  const styles = TONES[tone];
  return (
    <Card className={cn("h-full min-h-28 justify-between gap-1 px-4", styles.card)}>
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-xs font-medium break-words text-muted-foreground">{label}</p>
        {icon ? (
          <span className={cn("shrink-0 rounded-md p-1.5", styles.icon)} aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="h-8 w-24" />
      ) : (
        <p
          className={cn(
            "text-xl font-semibold tracking-tight tabular-nums md:text-2xl",
            styles.value
          )}
        >
          {value}
        </p>
      )}
      {helper ? <p className="text-xs break-words text-muted-foreground">{helper}</p> : null}
    </Card>
  );
}
