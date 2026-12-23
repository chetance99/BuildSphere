import { addDays, addMonthsClamped, parseISODate, startOfDay } from "./format";

export interface WorkValidityFields {
  work_date: string | null;
  validity: number | null;
}

export type WorkStatus = "active" | "expiring" | "expired" | "unscheduled";

export const WORK_STATUS_LABELS: Record<WorkStatus, string> = {
  active: "Active",
  expiring: "Expiring",
  expired: "Expired",
  unscheduled: "Unscheduled",
};

export const WORK_STATUS_COLORS: Record<WorkStatus, { bg: string; color: string }> = {
  active: { bg: "#dcfce7", color: "#166534" },
  expiring: { bg: "#fef3c7", color: "#92400e" },
  expired: { bg: "#fee2e2", color: "#991b1b" },
  unscheduled: { bg: "#e2e8f0", color: "#475569" },
};

export const WORK_STATUS_CHART_COLORS: Record<WorkStatus, string> = {
  active: "#16a34a",
  expiring: "#d97706",
  expired: "#dc2626",
  unscheduled: "#64748b",
};

export function getWorkExpiryDate(work: WorkValidityFields): Date | null {
  if (
    !work.work_date ||
    work.validity === null ||
    work.validity === undefined ||
    Number.isNaN(work.validity)
  ) {
    return null;
  }
  const start = parseISODate(work.work_date);
  if (!start) return null;
  return addMonthsClamped(start, Number(work.validity));
}

export function getWorkStatus(work: WorkValidityFields, now: Date = new Date()): WorkStatus {
  const expiry = getWorkExpiryDate(work);
  if (!expiry) return "unscheduled";
  const today = startOfDay(now);
  if (expiry < today) return "expired";
  if (expiry <= addDays(today, 30)) return "expiring";
  return "active";
}
