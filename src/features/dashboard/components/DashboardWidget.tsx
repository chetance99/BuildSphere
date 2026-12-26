import type { ReactNode } from "react";
import { cn } from "../../../core/lib/utils";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { Card } from "../../../core/ui/primitives/card";
import { Spinner } from "../../../core/ui/primitives/spinner";

interface DashboardWidgetProps {
  title: string;
  subtitle?: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: ReactNode;
  bodyClassName?: string;
}

export function DashboardWidget({
  title,
  subtitle,
  loading,
  error,
  onRetry,
  isEmpty = false,
  emptyTitle = "No data yet",
  emptyDescription,
  children,
  bodyClassName = "min-h-60",
}: DashboardWidgetProps) {
  return (
    <Card className="h-full min-w-0 px-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>

      <div className={cn("flex flex-1 flex-col justify-center", bodyClassName)}>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
            <Spinner />
            <span>Loading...</span>
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} compact />
        ) : isEmpty ? (
          <EmptyState compact title={emptyTitle} description={emptyDescription} />
        ) : (
          <div className="w-full min-w-0">{children}</div>
        )}
      </div>
    </Card>
  );
}
