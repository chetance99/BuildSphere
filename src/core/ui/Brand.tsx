import { HardHat } from "lucide-react";
import { cn } from "@/core/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className
      )}
      aria-hidden="true"
    >
      <HardHat className="size-5" />
    </span>
  );
}
