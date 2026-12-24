import type {
  AttendanceExportRow,
  AttendanceStatus,
  AttendanceUpsertRow,
  Labourer,
} from "./types";

export function getManDays(status: AttendanceStatus): number {
  if (status === "present" || status === "overtime") return 1;
  if (status === "half_day") return 0.5;
  return 0;
}

export function getDayWage(row: AttendanceExportRow, dailyWage: number): number {
  if (row.status === "present") return dailyWage;
  if (row.status === "half_day") return dailyWage * 0.5;
  if (row.status === "overtime") {
    return dailyWage + (row.overtime_hours * dailyWage) / 8;
  }
  return 0;
}

export interface LabourerReportTotals {
  labourerId: string;
  name: string;
  dailyWage: number;
  markedDays: number;
  present: number;
  absent: number;
  halfDays: number;
  overtimeDays: number;
  overtimeHours: number;
  manDays: number;
  attendancePercent: number;
  estimatedWages: number;
  records: AttendanceExportRow[];
}

export function buildLabourerSummaries(
  labourers: Labourer[],
  records: AttendanceExportRow[],
  selectedLabourerIds: string[] | null
): LabourerReportTotals[] {
  const selected =
    selectedLabourerIds === null ? null : new Set(selectedLabourerIds);
  const labourerMap = new Map(labourers.map((labourer) => [labourer.id, labourer]));
  const grouped = new Map<string, AttendanceExportRow[]>();

  records.forEach((record) => {
    if (selected !== null && !selected.has(record.labourer_id)) return;
    const existing = grouped.get(record.labourer_id);
    if (existing) existing.push(record);
    else grouped.set(record.labourer_id, [record]);
  });

  const ids = new Set<string>();
  if (selected === null) {
    labourers.forEach((labourer) => ids.add(labourer.id));
  } else {
    selected.forEach((id) => ids.add(id));
  }
  grouped.forEach((_, id) => ids.add(id));

  const summaries: LabourerReportTotals[] = [];
  ids.forEach((id) => {
    const labourer = labourerMap.get(id);
    if (!labourer) return;
    const rows = grouped.get(id) ?? [];
    let present = 0;
    let absent = 0;
    let halfDays = 0;
    let overtimeDays = 0;
    let overtimeHours = 0;
    let manDays = 0;
    let estimatedWages = 0;

    rows.forEach((row) => {
      if (row.status === "present") present += 1;
      else if (row.status === "absent") absent += 1;
      else if (row.status === "half_day") halfDays += 1;
      else if (row.status === "overtime") {
        overtimeDays += 1;
        overtimeHours += row.overtime_hours;
      }
      manDays += getManDays(row.status);
      estimatedWages += getDayWage(row, labourer.daily_wage);
    });

    const markedDays = rows.length;
    summaries.push({
      labourerId: id,
      name: labourer.name,
      dailyWage: labourer.daily_wage,
      markedDays,
      present,
      absent,
      halfDays,
      overtimeDays,
      overtimeHours,
      manDays,
      attendancePercent: markedDays > 0 ? (manDays / markedDays) * 100 : 0,
      estimatedWages,
      records: rows,
    });
  });

  return summaries;
}

export interface AttendanceSheetRow {
  labourerId: string;
  status: AttendanceStatus | "";
  overtimeHours: string;
  note: string;
  existing: boolean;
}

export interface AttendanceSavePlan {
  rows: AttendanceUpsertRow[];
  deleteLabourerIds: string[];
}

export function buildAttendanceSavePlan(
  rows: AttendanceSheetRow[],
  siteId: string,
  date: string,
  now: Date = new Date()
): AttendanceSavePlan {
  const updatedAt = now.toISOString();
  const upsertRows: AttendanceUpsertRow[] = [];
  const deleteLabourerIds: string[] = [];

  rows.forEach((row) => {
    if (row.status === "") {
      if (row.existing) deleteLabourerIds.push(row.labourerId);
      return;
    }
    upsertRows.push({
      labourer_id: row.labourerId,
      site_id: siteId,
      date,
      status: row.status,
      overtime_hours: row.status === "overtime" ? Number(row.overtimeHours) : 0,
      note: row.note.trim() ? row.note.trim() : null,
      updated_at: updatedAt,
    });
  });

  return { rows: upsertRows, deleteLabourerIds };
}

export function validateDateRange(from: string, to: string): string | null {
  if (!from) return "From date is required";
  if (!to) return "To date is required";
  if (from > to) return "From date must be before To date";
  const fromDate = new Date(`${from}T00:00:00`);
  const toDate = new Date(`${to}T00:00:00`);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    return "Enter valid dates";
  }
  const diffDays = Math.round((toDate.getTime() - fromDate.getTime()) / 86_400_000);
  if (diffDays > 365) return "Date range cannot exceed 1 year";
  return null;
}
