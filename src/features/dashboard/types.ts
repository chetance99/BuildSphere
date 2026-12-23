export interface ExpiringWork {
  id: string;
  work_name: string;
  tender_id: number | null;
  expiryDate: string;
  daysLeft: number;
}

export interface WorksStats {
  totalWorks: number;
  activeWorks: number;
  totalContractValue: number;
  expiringWorks: ExpiringWork[];
}

export interface BillingTotals {
  billed: number;
  approved: number;
  pending: number;
}

export interface TodayAttendanceStats {
  activeLabourers: number;
  marked: number;
  present: number;
  absent: number;
  halfDay: number;
  overtime: number;
  estimatedLabourCost: number;
}

export interface SitesStats {
  activeSites: number;
  totalSites: number;
}

export interface BillingTrendPoint {
  key: string;
  label: string;
  submitted: number;
  approved: number;
}

export interface AttendanceTrendPoint {
  date: string;
  label: string;
  present: number;
  absent: number;
  halfDay: number;
  overtime: number;
}

export interface WorksByStatusCounts {
  active: number;
  expiring: number;
  expired: number;
  unscheduled: number;
}

export interface StockResourcePoint {
  resource: string;
  total: number;
  bySite: { site: string; quantity: number }[];
}

export type ActivityType = "work" | "bill" | "transfer" | "attendance";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  timestamp: string;
}

export interface SectionState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface DashboardSections {
  works: SectionState<WorksStats>;
  billing: SectionState<BillingTotals>;
  todayAttendance: SectionState<TodayAttendanceStats>;
  sites: SectionState<SitesStats>;
  billingTrend: SectionState<BillingTrendPoint[]>;
  attendanceTrend: SectionState<AttendanceTrendPoint[]>;
  worksByStatus: SectionState<WorksByStatusCounts>;
  stockBySite: SectionState<StockResourcePoint[]>;
  recentActivity: SectionState<ActivityEvent[]>;
}

export type DashboardSectionKey = keyof DashboardSections;
