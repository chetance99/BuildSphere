import { AlertTriangle, RotateCcw } from "lucide-react";
import { cn } from "@/core/lib/utils";
import { Button } from "./primitives/button";

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({ message, onRetry, compact = false }: ErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-4 text-center",
        compact ? "py-4" : "py-8"
      )}
    >
      <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
      <p className="text-sm break-words text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}
