import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  Building2,
  CalendarCheck,
  ClipboardList,
  Clock,
  Layers,
  Receipt,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { StatCard } from "../../../core/ui/StatCard";
import { Card } from "../../../core/ui/primitives/card";
import { BarSeriesChart } from "../../../core/ui/charts/BarSeriesChart";
import {
  DonutChart,
  type DonutDatum,
} from "../../../core/ui/charts/DonutChart";
import { StockBySiteChart } from "../../../core/ui/charts/StockBySiteChart";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../../../core/utils/format";
import {
  WORK_STATUS_CHART_COLORS,
  WORK_STATUS_LABELS,
  type WorkStatus,
} from "../../../core/utils/workStatus";
import { DashboardWidget } from "../components/DashboardWidget";
import { useDashboardData } from "../hooks";
import type { ActivityEvent, ActivityType } from "../types";

interface KpiSlotProps {
  label: string;
  value: ReactNode;
  helper?: string;
  icon?: ReactNode;
  tone?: "default" | "danger" | "success" | "warning";
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function KpiSlot({
  label,
  value,
  helper,
  icon,
  tone = "default",
  loading,
  error,
  onRetry,
}: KpiSlotProps) {
  if (error) {
    return (
      <Card className="h-full min-h-28 gap-1 px-4 ring-red-200">
        <div>
          <p className="text-xs font-medium text-destructive">{label}</p>
        </div>
        <ErrorState message={error} onRetry={onRetry} compact />
      </Card>
    );
  }

  return (
    <StatCard
      label={label}
      value={value}
      helper={loading ? undefined : helper}
      icon={icon}
      tone={tone}
      loading={loading}
    />
  );
}

const STATUS_ORDER: WorkStatus[] = ["active", "expiring", "expired", "unscheduled"];

const ACTIVITY_STYLES: Record<ActivityType, { icon: typeof Clock; className: string }> = {
  work: { icon: ClipboardList, className: "bg-sky-100 text-sky-800" },
  bill: { icon: Receipt, className: "bg-green-100 text-green-800" },
  transfer: { icon: ArrowLeftRight, className: "bg-amber-100 text-amber-800" },
  attendance: { icon: CalendarCheck, className: "bg-violet-100 text-violet-800" },
};

function formatActivityTime(timestamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(timestamp)) return formatDate(timestamp);
  return formatDateTime(timestamp);
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const { icon: Icon, className } = ACTIVITY_STYLES[event.type];
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-full ${className}`}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{event.title}</p>
        <p className="text-xs break-words text-muted-foreground">{event.description}</p>
      </div>
      <span className="text-xs whitespace-nowrap text-muted-foreground">
        {formatActivityTime(event.timestamp)}
      </span>
    </li>
  );
}

export default function DashboardPage() {
  const { sections, retry } = useDashboardData();

  const works = sections.works;
  const billing = sections.billing;
  const todayAttendance = sections.todayAttendance;
  const sites = sections.sites;

  const pendingRatio =
    billing.data && billing.data.billed > 0
      ? billing.data.pending / billing.data.billed
      : 0;
  const pendingPercent = pendingRatio * 100;
  const pendingFlagged = pendingPercent > 30;

  const billingTrend = sections.billingTrend.data ?? [];
  const billingChartData = billingTrend.map((point) => ({
    label: point.label,
    values: [point.submitted, point.approved],
  }));
  const billingHasData = billingTrend.some(
    (point) => point.submitted > 0 || point.approved > 0
  );

  const attendanceTrend = sections.attendanceTrend.data ?? [];
  const attendanceChartData = attendanceTrend.map((point) => ({
    label: point.label,
    values: [point.present, point.absent, point.halfDay, point.overtime],
  }));
  const attendanceHasData = attendanceTrend.some(
    (point) => point.present + point.absent + point.halfDay + point.overtime > 0
  );

  const statusData: DonutDatum[] = STATUS_ORDER.map((status) => ({
    label: WORK_STATUS_LABELS[status],
    value: sections.worksByStatus.data?.[status] ?? 0,
    color: WORK_STATUS_CHART_COLORS[status],
  }));
  const statusTotal = statusData.reduce((sum, item) => sum + item.value, 0);

  const stockBySite = sections.stockBySite.data ?? [];
  const recentActivity = sections.recentActivity.data ?? [];

  const expiringCount = works.data?.expiringWorks.length ?? 0;
  const nextExpiring = works.data?.expiringWorks[0];
  const expiringHelper =
    expiringCount > 0 && nextExpiring
      ? `Next: ${nextExpiring.work_name} in ${nextExpiring.daysLeft} day${
          nextExpiring.daysLeft === 1 ? "" : "s"
        } · View list →`
      : "Nothing expiring in the next 30 days · View list →";

  const attendanceData = todayAttendance.data;
  const pendingHelper = billing.data
    ? `${pendingPercent.toFixed(1)}% of billed${pendingFlagged ? " · Above 30%" : ""}`
    : undefined;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="A live overview of works, billing, attendance and site stock."
      />

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiSlot
          label="Active Works"
          value={works.data?.activeWorks ?? 0}
          helper={
            works.data
              ? `${works.data.totalWorks} total work${works.data.totalWorks === 1 ? "" : "s"}`
              : undefined
          }
          icon={<ClipboardList size={18} />}
          loading={works.loading}
          error={works.error}
          onRetry={() => void retry("works")}
        />

        <KpiSlot
          label="Total Contract Value"
          value={formatCompactCurrency(works.data?.totalContractValue ?? 0)}
          helper={
            works.data
              ? `${formatCurrency(works.data.totalContractValue)} total`
              : undefined
          }
          icon={<Layers size={18} />}
          loading={works.loading}
          error={works.error}
          onRetry={() => void retry("works")}
        />

        <KpiSlot
          label="Billed"
          value={formatCompactCurrency(billing.data?.billed ?? 0)}
          helper={
            billing.data ? `${formatCurrency(billing.data.billed)} submitted` : undefined
          }
          icon={<Receipt size={18} />}
          loading={billing.loading}
          error={billing.error}
          onRetry={() => void retry("billing")}
        />

        <KpiSlot
          label="Approved"
          value={formatCompactCurrency(billing.data?.approved ?? 0)}
          helper={
            billing.data ? `${formatCurrency(billing.data.approved)} approved` : undefined
          }
          icon={<Wallet size={18} />}
          tone="success"
          loading={billing.loading}
          error={billing.error}
          onRetry={() => void retry("billing")}
        />

        <KpiSlot
          label="Pending"
          value={formatCompactCurrency(billing.data?.pending ?? 0)}
          helper={pendingHelper}
          icon={
            pendingFlagged ? <TriangleAlert size={18} /> : <Clock size={18} />
          }
          tone={pendingFlagged ? "danger" : "default"}
          loading={billing.loading}
          error={billing.error}
          onRetry={() => void retry("billing")}
        />

        <KpiSlot
          label="Today's Attendance"
          value={`${
            (attendanceData?.present ?? 0) + (attendanceData?.overtime ?? 0)
          } / ${attendanceData?.activeLabourers ?? 0}`}
          helper={
            attendanceData
              ? `Working ${(attendanceData.present ?? 0) + (attendanceData.overtime ?? 0)} of ${attendanceData.activeLabourers} active · Present ${attendanceData.present} · OT ${attendanceData.overtime} · Half-day ${attendanceData.halfDay} · Absent ${attendanceData.absent}`
              : undefined
          }
          icon={<CalendarCheck size={18} />}
          loading={todayAttendance.loading}
          error={todayAttendance.error}
          onRetry={() => void retry("todayAttendance")}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {works.error ? (
          <KpiSlot
            label="Works Expiring in 30 Days"
            value={expiringCount}
            icon={<TriangleAlert size={18} />}
            loading={works.loading}
            error={works.error}
            onRetry={() => void retry("works")}
          />
        ) : (
          <Link
            to="/works?status=expiring"
            className="rounded-xl outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <KpiSlot
              label="Works Expiring in 30 Days"
              value={expiringCount}
              helper={expiringHelper}
              icon={<TriangleAlert size={18} />}
              tone={expiringCount > 0 ? "warning" : "default"}
              loading={works.loading}
              error={null}
              onRetry={() => void retry("works")}
            />
          </Link>
        )}

        <KpiSlot
          label="Active Sites"
          value={sites.data?.activeSites ?? 0}
          helper={
            sites.data
              ? `${sites.data.totalSites} total site${
                  sites.data.totalSites === 1 ? "" : "s"
                } · ${sites.data.totalSites - sites.data.activeSites} inactive`
              : undefined
          }
          icon={<Building2 size={18} />}
          loading={sites.loading}
          error={sites.error}
          onRetry={() => void retry("sites")}
        />

        <KpiSlot
          label="Estimated Labour Cost Today"
          value={formatCompactCurrency(attendanceData?.estimatedLabourCost ?? 0)}
          helper={
            attendanceData
              ? `${formatCurrency(
                  Math.round(attendanceData.estimatedLabourCost)
                )} estimated${attendanceData.marked === 0 ? " · No attendance marked yet" : ""}`
              : undefined
          }
          icon={<Wallet size={18} />}
          loading={todayAttendance.loading}
          error={todayAttendance.error}
          onRetry={() => void retry("todayAttendance")}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardWidget
          title="Billing Over 12 Months"
          subtitle="Submitted vs approved bills by month"
          loading={sections.billingTrend.loading}
          error={sections.billingTrend.error}
          onRetry={() => void retry("billingTrend")}
          isEmpty={!billingHasData}
          emptyTitle="No billing history yet"
          emptyDescription="Bills added to works will appear here by month."
        >
          <BarSeriesChart
            data={billingChartData}
            series={[
              { name: "Submitted", color: "#257de0" },
              { name: "Approved", color: "#f47230" },
            ]}
            formatValue={(value) => formatCurrency(value)}
          />
        </DashboardWidget>

        <DashboardWidget
          title="Attendance Over 14 Days"
          subtitle="Daily status counts across all sites"
          loading={sections.attendanceTrend.loading}
          error={sections.attendanceTrend.error}
          onRetry={() => void retry("attendanceTrend")}
          isEmpty={!attendanceHasData}
          emptyTitle="No attendance in the last 14 days"
          emptyDescription="Mark attendance to see the daily trend here."
        >
          <BarSeriesChart
            stacked
            data={attendanceChartData}
            series={[
              { name: "Present", color: "#15803d" },
              { name: "Absent", color: "#dc2626" },
              { name: "Half-day", color: "#eda100" },
              { name: "Overtime", color: "#4a3aa7" },
            ]}
          />
        </DashboardWidget>

        <DashboardWidget
          title="Works by Status"
          subtitle="Derived from work date and validity"
          loading={sections.worksByStatus.loading}
          error={sections.worksByStatus.error}
          onRetry={() => void retry("worksByStatus")}
          isEmpty={statusTotal === 0}
          emptyTitle="No works yet"
          emptyDescription="Create a work item to see the status breakdown."
        >
          <DonutChart data={statusData} />
        </DashboardWidget>

        <DashboardWidget
          title="Stock by Site"
          subtitle="Top 5 resources by total quantity across sites"
          loading={sections.stockBySite.loading}
          error={sections.stockBySite.error}
          onRetry={() => void retry("stockBySite")}
          isEmpty={stockBySite.length === 0}
          emptyTitle="No site stock yet"
          emptyDescription="Add stock to a resource from the Resources page to see this chart."
        >
          <StockBySiteChart data={stockBySite} />
        </DashboardWidget>
      </div>

      <DashboardWidget
        title="Recent Activity"
        subtitle="Last 10 events across works, bills, transfers and attendance"
        loading={sections.recentActivity.loading}
        error={sections.recentActivity.error}
        onRetry={() => void retry("recentActivity")}
        isEmpty={recentActivity.length === 0}
        emptyTitle="No activity yet"
        emptyDescription="New works, bills, stock transfers and attendance will appear here."
        bodyClassName="min-h-30"
      >
        <ul className="divide-y">
          {recentActivity.map((event) => (
            <ActivityRow key={event.id} event={event} />
          ))}
        </ul>
      </DashboardWidget>

      <p className="mt-3 text-xs text-muted-foreground">
        All amounts are shown in Indian Rupees (₹) with Indian digit grouping.
      </p>
    </div>
  );
}
