import type { ReactNode } from "react";
import { Badge } from "./primitives/badge";

interface StatusBadgeProps {
  children: ReactNode;
  bg: string;
  color: string;
}

export function StatusBadge({ children, bg, color }: StatusBadgeProps) {
  return <Badge style={{ background: bg, color }}>{children}</Badge>;
}
