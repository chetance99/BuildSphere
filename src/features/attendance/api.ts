import { AppError, toAppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";
import type {
  AttendanceExportRow,
  AttendanceRecord,
  AttendanceSite,
  AttendanceStatus,
  AttendanceUpsertRow,
  Labourer,
  SaveLabourerInput,
} from "./types";

interface RawLabourer {
  id: string;
  name: string;
  phone: string | null;
  trade: string | null;
  daily_wage: number | string;
  site_id: string | null;
  is_active: boolean;
  created_at: string;
}

export async function listAttendanceSites(): Promise<AttendanceSite[]> {
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, is_active")
    .order("name");
  if (error) throw toAppError(error);
  return (data ?? []) as AttendanceSite[];
}

export async function listLabourers(): Promise<Labourer[]> {
  const [labourersResult, sitesResult] = await Promise.all([
    supabase
      .from("labourers")
      .select("id, name, phone, trade, daily_wage, site_id, is_active, created_at")
      .order("name"),
    supabase.from("sites").select("id, name"),
  ]);

  if (labourersResult.error) throw toAppError(labourersResult.error);
  if (sitesResult.error) throw toAppError(sitesResult.error);

  const siteNames = new Map<string, string>();
  ((sitesResult.data ?? []) as { id: string; name: string }[]).forEach((site) => {
    siteNames.set(site.id, site.name);
  });

  return ((labourersResult.data ?? []) as RawLabourer[]).map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    trade: row.trade,
    daily_wage: Number(row.daily_wage ?? 0),
    site_id: row.site_id,
    site_name: row.site_id ? siteNames.get(row.site_id) ?? null : null,
    is_active: row.is_active,
    created_at: row.created_at,
  }));
}

export async function saveLabourer(input: SaveLabourerInput): Promise<Labourer> {
  const name = input.name.trim();
  if (!name) throw new AppError("Labourer name is required");
  if (!Number.isFinite(input.daily_wage) || input.daily_wage < 0) {
    throw new AppError("Daily wage cannot be negative");
  }

  const payload = {
    name,
    phone: input.phone.trim() ? input.phone.trim() : null,
    trade: input.trade.trim() ? input.trade.trim() : null,
    daily_wage: input.daily_wage,
    site_id: input.site_id || null,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("labourers")
      .update(payload)
      .eq("id", input.id)
      .select("id, name, phone, trade, daily_wage, site_id, is_active, created_at")
      .single();
    if (error) throw toAppError(error);
    const row = data as RawLabourer;
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      trade: row.trade,
      daily_wage: Number(row.daily_wage ?? 0),
      site_id: row.site_id,
      site_name: null,
      is_active: row.is_active,
      created_at: row.created_at,
    };
  }

  const { data, error } = await supabase
    .from("labourers")
    .insert(payload)
    .select("id, name, phone, trade, daily_wage, site_id, is_active, created_at")
    .single();
  if (error) throw toAppError(error);
  const row = data as RawLabourer;
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    trade: row.trade,
    daily_wage: Number(row.daily_wage ?? 0),
    site_id: row.site_id,
    site_name: null,
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

export async function listAttendanceForDate(date: string): Promise<AttendanceRecord[]> {
  const { data, error } = await supabase
    .from("attendance")
    .select("id, labourer_id, site_id, date, status, overtime_hours, note, updated_at")
    .eq("date", date);
  if (error) throw toAppError(error);
  return ((data ?? []) as (Omit<AttendanceRecord, "overtime_hours"> & {
    overtime_hours: number | string;
  })[]).map((row) => ({
    ...row,
    overtime_hours: Number(row.overtime_hours ?? 0),
  }));
}

export async function upsertAttendance(rows: AttendanceUpsertRow[]): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await supabase
    .from("attendance")
    .upsert(rows, { onConflict: "labourer_id,date" });
  if (error) throw toAppError(error);
}

export async function saveAttendanceSheet(input: {
  date: string;
  siteId: string;
  rows: AttendanceUpsertRow[];
  deleteLabourerIds: string[];
}): Promise<void> {
  if (input.rows.length === 0 && input.deleteLabourerIds.length === 0) return;
  const { error } = await supabase.rpc("save_attendance_sheet", {
    p_date: input.date,
    p_site_id: input.siteId,
    p_rows: input.rows,
    p_delete_labourer_ids: input.deleteLabourerIds,
  });
  if (error) throw toAppError(error);
}

export async function listAttendanceReport(params: {
  from: string;
  to: string;
  siteId: string | null;
}): Promise<AttendanceExportRow[]> {
  let query = supabase
    .from("attendance")
    .select("id, labourer_id, site_id, date, status, overtime_hours, note, updated_at")
    .gte("date", params.from)
    .lte("date", params.to)
    .order("date", { ascending: true });

  if (params.siteId) {
    query = query.eq("site_id", params.siteId);
  }

  const { data, error } = await query;
  if (error) throw toAppError(error);

  return ((data ?? []) as (Omit<AttendanceExportRow, "overtime_hours"> & {
    overtime_hours: number | string;
  })[]).map((row) => ({
    ...row,
    status: row.status as AttendanceStatus,
    overtime_hours: Number(row.overtime_hours ?? 0),
  }));
}
