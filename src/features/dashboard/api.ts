import { toAppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";
import {
  addDays,
  formatCurrency,
  formatDate,
  formatIndianNumber,
  startOfDay,
  toISODate,
} from "../../core/utils/format";
import {
  getWorkExpiryDate,
  getWorkStatus,
  type WorkStatus,
} from "../../core/utils/workStatus";
import type {
  ActivityEvent,
  AttendanceTrendPoint,
  BillingTotals,
  BillingTrendPoint,
  ExpiringWork,
  SitesStats,
  StockResourcePoint,
  TodayAttendanceStats,
  WorksByStatusCounts,
  WorksStats,
} from "./types";

interface RawWorkItem {
  id: string;
  work_name: string;
  tender_id: number | null;
  cost: number | string | null;
  final_amount: number | string | null;
  work_date: string | null;
  validity: number | null;
  created_at?: string | null;
}

type RawAttendanceStatus = "present" | "absent" | "half_day" | "overtime";

interface RawTrendWorksRow {
  id?: string;
  work_name?: string;
  work_date?: string | null;
  created_at?: string | null;
}

function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function fetchWorksStats(): Promise<WorksStats> {
  const { data, error } = await supabase
    .from("work_items")
    .select("id, work_name, tender_id, cost, final_amount, work_date, validity");
  if (error) throw toAppError(error);

  const rows = (data ?? []) as RawWorkItem[];
  const now = new Date();
  const today = startOfDay(now);

  let activeWorks = 0;
  let totalContractValue = 0;
  const expiringWorks: ExpiringWork[] = [];

  rows.forEach((row) => {
    totalContractValue += toNumber(row.final_amount ?? row.cost);
    const status = getWorkStatus(
      { work_date: row.work_date, validity: row.validity },
      now
    );
    if (status === "active") activeWorks += 1;
    if (status === "expiring") {
      const expiry = getWorkExpiryDate({ work_date: row.work_date, validity: row.validity });
      if (expiry) {
        const daysLeft = Math.max(
          0,
          Math.ceil((expiry.getTime() - today.getTime()) / 86_400_000)
        );
        expiringWorks.push({
          id: row.id,
          work_name: row.work_name,
          tender_id: row.tender_id,
          expiryDate: toISODate(expiry),
          daysLeft,
        });
      }
    }
  });

  expiringWorks.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  return {
    totalWorks: rows.length,
    activeWorks,
    totalContractValue,
    expiringWorks,
  };
}

export async function fetchBillingTotals(): Promise<BillingTotals> {
  const { data, error } = await supabase
    .from("work_finances")
    .select("submitted_bill, approved_bill, pending_amount");
  if (error) throw toAppError(error);

  const rows = (data ?? []) as {
    submitted_bill: number | string | null;
    approved_bill: number | string | null;
    pending_amount: number | string | null;
  }[];

  let billed = 0;
  let approved = 0;
  let pending = 0;

  rows.forEach((row) => {
    const submitted = toNumber(row.submitted_bill);
    const approvedBill = toNumber(row.approved_bill);
    billed += submitted;
    approved += approvedBill;
    pending +=
      row.pending_amount === null || row.pending_amount === undefined
        ? submitted - approvedBill
        : toNumber(row.pending_amount);
  });

  return { billed, approved, pending };
}

export async function fetchTodayAttendance(): Promise<TodayAttendanceStats> {
  const today = toISODate(new Date());
  const [attendanceResult, labourersResult] = await Promise.all([
    supabase
      .from("attendance")
      .select("labourer_id, status, overtime_hours")
      .eq("date", today),
    supabase.from("labourers").select("id, daily_wage, is_active"),
  ]);

  if (attendanceResult.error) throw toAppError(attendanceResult.error);
  if (labourersResult.error) throw toAppError(labourersResult.error);

  const labourers = (labourersResult.data ?? []) as {
    id: string;
    daily_wage: number | string | null;
    is_active: boolean;
  }[];
  const wageById = new Map<string, number>();
  let activeLabourers = 0;
  labourers.forEach((labourer) => {
    wageById.set(labourer.id, toNumber(labourer.daily_wage));
    if (labourer.is_active) activeLabourers += 1;
  });

  const rows = (attendanceResult.data ?? []) as {
    labourer_id: string;
    status: RawAttendanceStatus;
    overtime_hours: number | string | null;
  }[];

  let present = 0;
  let absent = 0;
  let halfDay = 0;
  let overtime = 0;
  let estimatedLabourCost = 0;

  rows.forEach((row) => {
    const wage = wageById.get(row.labourer_id) ?? 0;
    if (row.status === "present") {
      present += 1;
      estimatedLabourCost += wage;
    } else if (row.status === "absent") {
      absent += 1;
    } else if (row.status === "half_day") {
      halfDay += 1;
      estimatedLabourCost += wage * 0.5;
    } else if (row.status === "overtime") {
      overtime += 1;
      estimatedLabourCost += wage + (toNumber(row.overtime_hours) * wage) / 8;
    }
  });

  return {
    activeLabourers,
    marked: rows.length,
    present,
    absent,
    halfDay,
    overtime,
    estimatedLabourCost,
  };
}

export async function fetchSitesStats(): Promise<SitesStats> {
  const { data, error } = await supabase.from("sites").select("id, is_active");
  if (error) throw toAppError(error);
  const rows = (data ?? []) as { id: string; is_active: boolean }[];
  return {
    activeSites: rows.filter((row) => row.is_active).length,
    totalSites: rows.length,
  };
}

export async function fetchBillingTrend(): Promise<BillingTrendPoint[]> {
  const now = new Date();
  const months: BillingTrendPoint[] = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      submitted: 0,
      approved: 0,
    };
  });
  const monthByKey = new Map(months.map((month) => [month.key, month]));

  const { data, error } = await supabase
    .from("work_finances")
    .select("submitted_bill, submitted_date, approved_bill, approved_date");
  if (error) throw toAppError(error);

  const rows = (data ?? []) as {
    submitted_bill: number | string | null;
    submitted_date: string | null;
    approved_bill: number | string | null;
    approved_date: string | null;
  }[];

  rows.forEach((row) => {
    if (row.submitted_date) {
      const point = monthByKey.get(String(row.submitted_date).slice(0, 7));
      if (point) point.submitted += toNumber(row.submitted_bill);
    }
    if (row.approved_date) {
      const point = monthByKey.get(String(row.approved_date).slice(0, 7));
      if (point) point.approved += toNumber(row.approved_bill);
    }
  });

  return months;
}

export async function fetchAttendanceTrend(): Promise<AttendanceTrendPoint[]> {
  const todayDate = startOfDay(new Date());
  const days: AttendanceTrendPoint[] = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(todayDate, -(13 - index));
    return {
      date: toISODate(date),
      label: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      present: 0,
      absent: 0,
      halfDay: 0,
      overtime: 0,
    };
  });
  const dayByDate = new Map(days.map((day) => [day.date, day]));
  const from = days[0]?.date ?? toISODate(todayDate);
  const to = toISODate(todayDate);

  const { data, error } = await supabase
    .from("attendance")
    .select("date, status")
    .gte("date", from)
    .lte("date", to);
  if (error) throw toAppError(error);

  const rows = (data ?? []) as { date: string; status: RawAttendanceStatus }[];
  rows.forEach((row) => {
    const day = dayByDate.get(String(row.date).slice(0, 10));
    if (!day) return;
    if (row.status === "present") day.present += 1;
    else if (row.status === "absent") day.absent += 1;
    else if (row.status === "half_day") day.halfDay += 1;
    else if (row.status === "overtime") day.overtime += 1;
  });

  return days;
}

export async function fetchWorksByStatus(): Promise<WorksByStatusCounts> {
  const { data, error } = await supabase.from("work_items").select("work_date, validity");
  if (error) throw toAppError(error);

  const counts: WorksByStatusCounts = {
    active: 0,
    expiring: 0,
    expired: 0,
    unscheduled: 0,
  };
  ((data ?? []) as { work_date: string | null; validity: number | null }[]).forEach(
    (row) => {
      const status: WorkStatus = getWorkStatus({
        work_date: row.work_date,
        validity: row.validity,
      });
      counts[status] += 1;
    }
  );
  return counts;
}

export async function fetchStockBySite(): Promise<StockResourcePoint[]> {
  const [stockResult, resourcesResult, sitesResult] = await Promise.all([
    supabase.from("site_resources").select("resource_id, site_id, quantity"),
    supabase.from("resources").select("id, name"),
    supabase.from("sites").select("id, name"),
  ]);
  if (stockResult.error) throw toAppError(stockResult.error);
  if (resourcesResult.error) throw toAppError(resourcesResult.error);
  if (sitesResult.error) throw toAppError(sitesResult.error);

  const resourceNames = new Map(
    ((resourcesResult.data ?? []) as { id: string; name: string }[]).map((row) => [
      row.id,
      row.name,
    ])
  );
  const siteNames = new Map(
    ((sitesResult.data ?? []) as { id: string; name: string }[]).map((row) => [
      row.id,
      row.name,
    ])
  );

  const grouped = new Map<
    string,
    { resource: string; total: number; bySite: Map<string, number> }
  >();

  ((stockResult.data ?? []) as {
    resource_id: string;
    site_id: string;
    quantity: number | string | null;
  }[]).forEach((row) => {
    const quantity = toNumber(row.quantity);
    if (quantity <= 0) return;
    let entry = grouped.get(row.resource_id);
    if (!entry) {
      entry = {
        resource: resourceNames.get(row.resource_id) ?? "Unknown resource",
        total: 0,
        bySite: new Map<string, number>(),
      };
      grouped.set(row.resource_id, entry);
    }
    entry.total += quantity;
    const siteName = siteNames.get(row.site_id) ?? "Unknown site";
    entry.bySite.set(siteName, (entry.bySite.get(siteName) ?? 0) + quantity);
  });

  return Array.from(grouped.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)
    .map((entry) => ({
      resource: entry.resource,
      total: entry.total,
      bySite: Array.from(entry.bySite.entries())
        .map(([site, quantity]) => ({ site, quantity }))
        .sort((a, b) => b.quantity - a.quantity),
    }));
}

export async function fetchRecentActivity(): Promise<ActivityEvent[]> {
  const [
    recentWorksResult,
    workNamesResult,
    submittedBillsResult,
    approvedBillsResult,
    transfersResult,
    attendanceResult,
    resourcesResult,
    sitesResult,
  ] = await Promise.all([
    supabase
      .from("work_items")
      .select("*")
      .order("work_date", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(20),
    supabase.from("work_items").select("id, work_name"),
    supabase
      .from("work_finances")
      .select("id, work_item_id, submitted_bill, submitted_date")
      .not("submitted_date", "is", null)
      .order("submitted_date", { ascending: false })
      .limit(20),
    supabase
      .from("work_finances")
      .select("id, work_item_id, approved_bill, approved_date")
      .not("approved_date", "is", null)
      .order("approved_date", { ascending: false })
      .limit(20),
    supabase
      .from("resource_transfers")
      .select("id, resource_id, from_site_id, to_site_id, quantity, type, unit, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("attendance")
      .select("id, labourer_id, site_id, date, status, overtime_hours, updated_at")
      .order("updated_at", { ascending: false })
      .limit(60),
    supabase.from("resources").select("id, name"),
    supabase.from("sites").select("id, name"),
  ]);

  if (recentWorksResult.error) throw toAppError(recentWorksResult.error);
  if (workNamesResult.error) throw toAppError(workNamesResult.error);
  if (submittedBillsResult.error) throw toAppError(submittedBillsResult.error);
  if (approvedBillsResult.error) throw toAppError(approvedBillsResult.error);
  if (transfersResult.error) throw toAppError(transfersResult.error);
  if (attendanceResult.error) throw toAppError(attendanceResult.error);
  if (resourcesResult.error) throw toAppError(resourcesResult.error);
  if (sitesResult.error) throw toAppError(sitesResult.error);

  const workNameById = new Map(
    ((workNamesResult.data ?? []) as { id: string; work_name: string }[]).map((row) => [
      row.id,
      row.work_name,
    ])
  );
  const resourceNameById = new Map(
    ((resourcesResult.data ?? []) as { id: string; name: string }[]).map((row) => [
      row.id,
      row.name,
    ])
  );
  const siteNameById = new Map(
    ((sitesResult.data ?? []) as { id: string; name: string }[]).map((row) => [
      row.id,
      row.name,
    ])
  );

  const events: ActivityEvent[] = [];

  ((recentWorksResult.data ?? []) as RawTrendWorksRow[]).forEach((row) => {
    const hasCreatedAt = Boolean(row.created_at);
    const timestamp = row.created_at || (row.work_date ? `${row.work_date}T00:00:00` : "");
    if (!timestamp || !row.id) return;
    events.push({
      id: `work-${row.id}`,
      type: "work",
      title: hasCreatedAt ? "Work added" : "Work scheduled",
      description: row.work_name ? row.work_name : "Work item",
      timestamp,
    });
  });

  ((submittedBillsResult.data ?? []) as {
    id: string;
    work_item_id: string;
    submitted_bill: number | string | null;
    submitted_date: string | null;
  }[]).forEach((row) => {
    const workName = workNameById.get(row.work_item_id) ?? "Work bill";
    if (row.submitted_date) {
      events.push({
        id: `bill-submitted-${row.id}`,
        type: "bill",
        title: "Bill submitted",
        description: `${workName} · ${formatCurrency(row.submitted_bill, "₹0")}`,
        timestamp: row.submitted_date,
      });
    }
  });

  ((approvedBillsResult.data ?? []) as {
    id: string;
    work_item_id: string;
    approved_bill: number | string | null;
    approved_date: string | null;
  }[]).forEach((row) => {
    const workName = workNameById.get(row.work_item_id) ?? "Work bill";
    if (row.approved_date) {
      events.push({
        id: `bill-approved-${row.id}`,
        type: "bill",
        title: "Bill approved",
        description: `${workName} · ${formatCurrency(row.approved_bill, "₹0")}`,
        timestamp: row.approved_date,
      });
    }
  });

  ((transfersResult.data ?? []) as {
    id: string;
    resource_id: string;
    from_site_id: string;
    to_site_id: string;
    quantity: number | string | null;
    type: string | null;
    unit: string | null;
    created_at: string;
  }[]).forEach((row) => {
    const resourceName = resourceNameById.get(row.resource_id) ?? "Resource";
    const typePart = row.type ? ` (${row.type})` : "";
    events.push({
      id: `transfer-${row.id}`,
      type: "transfer",
      title: "Stock transferred",
      description: `${formatIndianNumber(row.quantity, "0")} ${row.unit ?? ""} ${resourceName}${typePart} · ${
        siteNameById.get(row.from_site_id) ?? "Unknown site"
      } → ${siteNameById.get(row.to_site_id) ?? "Unknown site"}`,
      timestamp: row.created_at,
    });
  });

  const attendanceGroups = new Map<
    string,
    {
      date: string;
      siteId: string;
      count: number;
      present: number;
      absent: number;
      halfDay: number;
      overtime: number;
      latest: string;
    }
  >();

  ((attendanceResult.data ?? []) as {
    id: string;
    labourer_id: string;
    site_id: string;
    date: string;
    status: RawAttendanceStatus;
    overtime_hours: number | string | null;
    updated_at: string | null;
  }[]).forEach((row) => {
    const key = `${row.date}|${row.site_id}`;
    let group = attendanceGroups.get(key);
    if (!group) {
      group = {
        date: row.date,
        siteId: row.site_id,
        count: 0,
        present: 0,
        absent: 0,
        halfDay: 0,
        overtime: 0,
        latest: row.updated_at ?? `${row.date}T00:00:00`,
      };
      attendanceGroups.set(key, group);
    }
    group.count += 1;
    if (row.status === "present") group.present += 1;
    else if (row.status === "absent") group.absent += 1;
    else if (row.status === "half_day") group.halfDay += 1;
    else if (row.status === "overtime") group.overtime += 1;
    if (row.updated_at && row.updated_at > group.latest) group.latest = row.updated_at;
  });

  attendanceGroups.forEach((group, key) => {
    const siteName = siteNameById.get(group.siteId) ?? "Site";
    events.push({
      id: `attendance-${key}`,
      type: "attendance",
      title: "Attendance marked",
      description: `${siteName} · ${group.count} labourer${
        group.count === 1 ? "" : "s"
      } on ${formatDate(group.date)} (P:${group.present}, A:${group.absent}, H:${group.halfDay}, OT:${group.overtime})`,
      timestamp: group.latest,
    });
  });

  return events
    .sort((a, b) => {
      const aTime = new Date(a.timestamp).getTime();
      const bTime = new Date(b.timestamp).getTime();
      const safeA = Number.isNaN(aTime) ? 0 : aTime;
      const safeB = Number.isNaN(bTime) ? 0 : bTime;
      return safeB - safeA;
    })
    .slice(0, 10);
}

