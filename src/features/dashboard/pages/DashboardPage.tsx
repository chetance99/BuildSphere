import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Flex, SimpleGrid, Text } from "@chakra-ui/react";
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
import {
  DonutChart,
  type DonutDatum,
} from "../../../core/ui/charts/DonutChart";
import { GroupedBarChart } from "../../../core/ui/charts/GroupedBarChart";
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
      <Box
        bg="white"
        border="1px solid"
        borderColor="gray.200"
        borderTop="3px solid"
        borderTopColor="#dc2626"
        rounded="md"
        p={4}
        shadow="sm"
        minH="112px"
        display="flex"
        flexDirection="column"
      >
        <Text
          fontSize="xs"
          fontWeight="600"
          color="#b91c1c"
          textTransform="uppercase"
          letterSpacing="0.04em"
          mb={1}
        >
          {label}
        </Text>
        <ErrorState message={error} onRetry={onRetry} compact />
      </Box>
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

function ActivityIcon({ type }: { type: ActivityType }) {
  if (type === "work") return <ClipboardList size={16} color="#0f4866" />;
  if (type === "bill") return <Receipt size={16} color="#16a34a" />;
  if (type === "transfer") return <ArrowLeftRight size={16} color="#d97706" />;
  return <CalendarCheck size={16} color="#6d3aa7" />;
}

const ACTIVITY_BG: Record<ActivityType, string> = {
  work: "#e8f1f7",
  bill: "#dcfce7",
  transfer: "#fef3c7",
  attendance: "#f1eafb",
};

function formatActivityTime(timestamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(timestamp)) return formatDate(timestamp);
  return formatDateTime(timestamp);
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  return (
    <Flex
      gap={3}
      py={2.5}
      borderBottom="1px solid"
      borderColor="gray.100"
      align="flex-start"
      _last={{ borderBottom: "none" }}
    >
      <Flex
        w="32px"
        h="32px"
        flexShrink={0}
        rounded="full"
        align="center"
        justify="center"
        bg={ACTIVITY_BG[event.type]}
      >
        <ActivityIcon type={event.type} />
      </Flex>
      <Box flex="1" minW={0}>
        <Text fontSize="sm" fontWeight="600" color="gray.800">
          {event.title}
        </Text>
        <Text fontSize="xs" color="gray.600" wordBreak="break-word">
          {event.description}
        </Text>
      </Box>
      <Text fontSize="xs" color="gray.400" whiteSpace="nowrap">
        {formatActivityTime(event.timestamp)}
      </Text>
    </Flex>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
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

  const openExpiringWorks = () => navigate("/works?status=expiring");

  return (
    <Box>
      <PageHeader
        title="Dashboard"
        description="A live overview of works, billing, attendance and site stock."
      />

      <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap={4} mb={4}>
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
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={4}>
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
          <Box
            role="link"
            tabIndex={0}
            cursor="pointer"
            rounded="md"
            onClick={openExpiringWorks}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openExpiringWorks();
              }
            }}
            _focusVisible={{ outline: "2px solid", outlineColor: "blue.500", outlineOffset: "2px" }}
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
          </Box>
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
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, xl: 2 }} gap={4} mb={4}>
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
          <GroupedBarChart
            data={billingChartData}
            series={[
              { name: "Submitted", color: "#0f4866" },
              { name: "Approved", color: "#6d3aa7" },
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
          <GroupedBarChart
            data={attendanceChartData}
            series={[
              { name: "Present", color: "#16a34a" },
              { name: "Absent", color: "#dc2626" },
              { name: "Half-day", color: "#d97706" },
              { name: "Overtime", color: "#4f46e5" },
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
          <Flex
            direction={{ base: "column", sm: "row" }}
            align="center"
            justify="center"
            gap={6}
            py={2}
          >
            <DonutChart data={statusData} />
            <Flex direction="column" gap={2} minW={{ base: "100%", sm: "170px" }}>
              {statusData.map((item) => (
                <Flex
                  key={item.label}
                  justify="space-between"
                  align="center"
                  gap={4}
                  fontSize="sm"
                >
                  <Flex align="center" gap={2} color="gray.700">
                    <Box
                      w="10px"
                      h="10px"
                      rounded="sm"
                      bg={item.color}
                      flexShrink={0}
                    />
                    {item.label}
                  </Flex>
                  <Text fontWeight="700" color="gray.800">
                    {item.value}
                  </Text>
                </Flex>
              ))}
            </Flex>
          </Flex>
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
      </SimpleGrid>

      <DashboardWidget
        title="Recent Activity"
        subtitle="Last 10 events across works, bills, transfers and attendance"
        loading={sections.recentActivity.loading}
        error={sections.recentActivity.error}
        onRetry={() => void retry("recentActivity")}
        isEmpty={recentActivity.length === 0}
        emptyTitle="No activity yet"
        emptyDescription="New works, bills, stock transfers and attendance will appear here."
        minH="120px"
      >
        <Box>
          {recentActivity.map((event) => (
            <ActivityRow key={event.id} event={event} />
          ))}
        </Box>
      </DashboardWidget>

      <Text fontSize="xs" color="gray.400" mt={3}>
        All amounts are shown in Indian Rupees (₹) with Indian digit grouping.
      </Text>
    </Box>
  );
}
