export interface AttendanceSite {
  id: string;
  name: string;
  is_active: boolean;
}

export interface Labourer {
  id: string;
  name: string;
  phone: string | null;
  trade: string | null;
  daily_wage: number;
  site_id: string | null;
  site_name: string | null;
  is_active: boolean;
  created_at: string;
}

export interface SaveLabourerInput {
  id?: string;
  name: string;
  phone: string;
  trade: string;
  daily_wage: number;
  site_id: string | null;
  is_active: boolean;
}

export type AttendanceStatus = "present" | "absent" | "half_day" | "overtime";

export const ATTENDANCE_STATUS_OPTIONS: {
  value: AttendanceStatus;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
}[] = [
  { value: "present", label: "Present", shortLabel: "P", color: "#166534", bg: "#dcfce7" },
  { value: "absent", label: "Absent", shortLabel: "A", color: "#991b1b", bg: "#fee2e2" },
  { value: "half_day", label: "Half-day", shortLabel: "H", color: "#92400e", bg: "#fef3c7" },
  { value: "overtime", label: "Overtime", shortLabel: "OT", color: "#3730a3", bg: "#e0e7ff" },
];

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  half_day: "Half-day",
  overtime: "Overtime",
};

export interface AttendanceRecord {
  id: string;
  labourer_id: string;
  site_id: string;
  date: string;
  status: AttendanceStatus;
  overtime_hours: number;
  note: string | null;
  updated_at: string;
}

export interface AttendanceUpsertRow {
  labourer_id: string;
  site_id: string;
  date: string;
  status: AttendanceStatus;
  overtime_hours: number;
  note: string | null;
  updated_at: string;
}

export interface AttendanceExportRow {
  id: string;
  labourer_id: string;
  site_id: string;
  date: string;
  status: AttendanceStatus;
  overtime_hours: number;
  note: string | null;
  updated_at: string;
}
