import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Download,
  Wallet,
} from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { usePagination } from "../../../core/hooks/pagination";
import { Checkbox } from "../../../core/ui/Checkbox";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { DateInput } from "../../../core/ui/DateInput";
import { EmptyState } from "../../../core/ui/EmptyState";
import { Pagination } from "../../../core/ui/Pagination";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Notice } from "../../../core/ui/Notice";
import { StatCard } from "../../../core/ui/StatCard";
import { StatusBadge } from "../../../core/ui/StatusBadge";
import { Button } from "../../../core/ui/primitives/button";
import { Card } from "../../../core/ui/primitives/card";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { Spinner } from "../../../core/ui/primitives/spinner";
import { useToast } from "../../../core/ui/toaster/useToast";
import { downloadCsv, toCsv, type CsvValue } from "../../../core/utils/csv";
import { addDays, formatCurrency, formatDate, formatIndianNumber, toISODate } from "../../../core/utils/format";
import { listAttendanceReport } from "../api";
import { useAttendanceSites, useLabourers } from "../hooks";
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_OPTIONS,
  type AttendanceExportRow,
} from "../types";
import {
  buildLabourerSummaries,
  getDayWage,
  getManDays,
  validateDateRange,
  type LabourerReportTotals,
} from "../utils";

type SortKey =
  | "name"
  | "manDays"
  | "attendancePercent"
  | "overtimeHours"
  | "estimatedWages";

const SORT_LABELS: Record<SortKey, string> = {
  name: "Labourer",
  overtimeHours: "OT Hours",
  manDays: "Man-days",
  attendancePercent: "Attendance %",
  estimatedWages: "Est. Wages",
};

function AttendanceBadge({ status }: { status: AttendanceExportRow["status"] }) {
  const option = ATTENDANCE_STATUS_OPTIONS.find((item) => item.value === status);
  return (
    <StatusBadge bg={option?.bg ?? "#e2e8f0"} color={option?.color ?? "#475569"}>
      {ATTENDANCE_STATUS_LABELS[status]}
    </StatusBadge>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

export default function ReportsPage() {
  const toast = useToast();
  const sitesState = useAttendanceSites();
  const labourersState = useLabourers();

  const today = useMemo(() => toISODate(new Date()), []);
  const [from, setFrom] = useState(() => toISODate(addDays(new Date(), -29)));
  const [to, setTo] = useState(today);
  const [siteId, setSiteId] = useState("");
  const [selectedLabourerIds, setSelectedLabourerIds] = useState<string[] | null>(null);

  const [records, setRecords] = useState<AttendanceExportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [drillLabourerId, setDrillLabourerId] = useState<string | null>(null);

  const rangeError = validateDateRange(from, to);

  const allLabourerIds = useMemo(
    () => labourersState.labourers.map((labourer) => labourer.id),
    [labourersState.labourers]
  );
  const effectiveSelectedIds = selectedLabourerIds ?? allLabourerIds;
  const noLabourersSelected =
    selectedLabourerIds !== null && selectedLabourerIds.length === 0;

  useEffect(() => {
    if (rangeError) {
      setLoading(false);
      return;
    }
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await listAttendanceReport({
          from,
          to,
          siteId: siteId || null,
        });
        if (active) setRecords(rows);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Could not load attendance report."));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [from, to, siteId, rangeError, reloadToken]);

  const summaries = useMemo(
    () => buildLabourerSummaries(labourersState.labourers, records, selectedLabourerIds),
    [labourersState.labourers, records, selectedLabourerIds]
  );
  const hasReportRows = summaries.some((summary) => summary.records.length > 0);

  const sortedSummaries = useMemo(() => {
    const list = [...summaries];
    list.sort((a, b) => {
      if (sortKey === "name") {
        return sortDirection === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      const left = a[sortKey];
      const right = b[sortKey];
      return sortDirection === "asc" ? left - right : right - left;
    });
    return list;
  }, [summaries, sortKey, sortDirection]);

  const summaryPagination = usePagination({
    totalItems: sortedSummaries.length,
    initialPageSize: 10,
    resetKey: `${from}|${to}|${siteId}|${sortKey}|${sortDirection}|${
      selectedLabourerIds ? selectedLabourerIds.join(",") : "all"
    }|${reloadToken}`,
  });
  const pagedSummaries = sortedSummaries.slice(
    summaryPagination.startIndex,
    summaryPagination.endIndex
  );

  const totals = summaries.reduce(
    (acc, summary) => {
      acc.markedDays += summary.markedDays;
      acc.manDays += summary.manDays;
      acc.overtimeHours += summary.overtimeHours;
      acc.estimatedWages += summary.estimatedWages;
      return acc;
    },
    { markedDays: 0, manDays: 0, overtimeHours: 0, estimatedWages: 0 }
  );
  const overallAttendance =
    totals.markedDays > 0 ? (totals.manDays / totals.markedDays) * 100 : 0;

  const handleSort = useCallback(
    (key: SortKey) => {
      if (key === sortKey) {
        setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDirection(key === "name" ? "asc" : "desc");
      }
    },
    [sortKey]
  );

  const toggleLabourer = (id: string) => {
    if (selectedLabourerIds === null) {
      setSelectedLabourerIds(allLabourerIds.filter((item) => item !== id));
      return;
    }
    const next = selectedLabourerIds.includes(id)
      ? selectedLabourerIds.filter((item) => item !== id)
      : [...selectedLabourerIds, id];
    setSelectedLabourerIds(next.length === allLabourerIds.length ? null : next);
  };

  const handleExport = () => {
    if (sortedSummaries.length === 0) return;
    const headers = [
      "Labourer",
      "Daily Wage",
      "Marked Days",
      "Present",
      "Absent",
      "Half-day",
      "Overtime",
      "Overtime Hours",
      "Man-days",
      "Attendance %",
      "Estimated Wages",
    ];
    const rows: CsvValue[][] = [
      headers,
      ...sortedSummaries.map((summary) => [
        summary.name,
        summary.dailyWage,
        summary.markedDays,
        summary.present,
        summary.absent,
        summary.halfDays,
        summary.overtimeDays,
        Number(summary.overtimeHours.toFixed(2)),
        Number(summary.manDays.toFixed(2)),
        Number(summary.attendancePercent.toFixed(1)),
        Number(summary.estimatedWages.toFixed(2)),
      ]),
    ];
    downloadCsv(`attendance-report-${from}-to-${to}.csv`, toCsv(rows));
    toast({ title: "Report exported", status: "success" });
  };

  const siteNameById = useMemo(() => {
    const map = new Map<string, string>();
    sitesState.sites.forEach((site) => map.set(site.id, site.name));
    return map;
  }, [sitesState.sites]);

  const drillSummary: LabourerReportTotals | null = drillLabourerId
    ? summaries.find((summary) => summary.labourerId === drillLabourerId) ?? null
    : null;

  const drillRecords = useMemo(() => {
    if (!drillSummary) return [];
    return [...drillSummary.records].sort((a, b) => {
      if (a.date === b.date) return 0;
      return a.date < b.date ? 1 : -1;
    });
  }, [drillSummary]);

  const drillPagination = usePagination({
    totalItems: drillRecords.length,
    initialPageSize: 10,
    resetKey: drillLabourerId ?? "",
  });
  const pagedDrillRecords = drillRecords.slice(
    drillPagination.startIndex,
    drillPagination.endIndex
  );

  const renderViewButton = (summary: LabourerReportTotals) => (
    <Button
      size="sm"
      variant="outline"
      onClick={() => setDrillLabourerId(summary.labourerId)}
      disabled={summary.records.length === 0}
    >
      View
    </Button>
  );

  const summaryColumns: DataTableColumn<LabourerReportTotals>[] = [
    {
      key: "name",
      header: SORT_LABELS.name,
      sortable: true,
      render: (summary) => <span className="font-medium">{summary.name}</span>,
    },
    { key: "marked", header: "Marked", align: "right", render: (summary) => summary.markedDays },
    { key: "present", header: "Present", align: "right", render: (summary) => summary.present },
    { key: "absent", header: "Absent", align: "right", render: (summary) => summary.absent },
    { key: "halfDays", header: "Half-day", align: "right", render: (summary) => summary.halfDays },
    {
      key: "overtimeDays",
      header: "Overtime",
      align: "right",
      render: (summary) => summary.overtimeDays,
    },
    {
      key: "overtimeHours",
      header: SORT_LABELS.overtimeHours,
      align: "right",
      sortable: true,
      render: (summary) => formatIndianNumber(summary.overtimeHours, "0"),
    },
    {
      key: "manDays",
      header: SORT_LABELS.manDays,
      align: "right",
      sortable: true,
      render: (summary) => formatIndianNumber(summary.manDays, "0"),
    },
    {
      key: "attendancePercent",
      header: SORT_LABELS.attendancePercent,
      align: "right",
      sortable: true,
      render: (summary) => `${summary.attendancePercent.toFixed(1)}%`,
    },
    {
      key: "estimatedWages",
      header: SORT_LABELS.estimatedWages,
      align: "right",
      sortable: true,
      render: (summary) => formatCurrency(Math.round(summary.estimatedWages)),
    },
    { key: "days", header: "Days", align: "right", render: renderViewButton },
  ];

  const renderSummaryCard = (summary: LabourerReportTotals) => (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-semibold break-words">{summary.name}</p>
        {renderViewButton(summary)}
      </div>
      <dl className="grid grid-cols-3 gap-2 border-t pt-2 text-xs">
        <Figure label="Marked" value={summary.markedDays} />
        <Figure label="Present" value={summary.present} />
        <Figure label="Absent" value={summary.absent} />
        <Figure label="Half-day" value={summary.halfDays} />
        <Figure label="Overtime" value={summary.overtimeDays} />
        <Figure label="OT Hours" value={formatIndianNumber(summary.overtimeHours, "0")} />
        <Figure label="Man-days" value={formatIndianNumber(summary.manDays, "0")} />
        <Figure label="Attendance" value={`${summary.attendancePercent.toFixed(1)}%`} />
        <Figure label="Est. Wages" value={formatCurrency(Math.round(summary.estimatedWages))} />
      </dl>
    </div>
  );

  const siteName = (record: AttendanceExportRow) =>
    siteNameById.get(record.site_id) ?? "Unknown site";
  const otHours = (record: AttendanceExportRow) =>
    record.status === "overtime" ? formatIndianNumber(record.overtime_hours, "0") : "-";
  const wage = (record: AttendanceExportRow) =>
    formatCurrency(Math.round(getDayWage(record, drillSummary?.dailyWage ?? 0)));

  const drillColumns: DataTableColumn<AttendanceExportRow>[] = [
    { key: "date", header: "Date", render: (record) => formatDate(record.date) },
    { key: "site", header: "Site", render: siteName },
    {
      key: "status",
      header: "Status",
      render: (record) => <AttendanceBadge status={record.status} />,
    },
    { key: "ot", header: "OT Hours", align: "right", render: otHours },
    {
      key: "manDays",
      header: "Man-days",
      align: "right",
      render: (record) => formatIndianNumber(getManDays(record.status), "0"),
    },
    { key: "wage", header: "Wage", align: "right", render: wage },
    {
      key: "note",
      header: "Note",
      render: (record) => <span className="text-muted-foreground">{record.note || "-"}</span>,
    },
  ];

  const renderDrillCard = (record: AttendanceExportRow) => (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-semibold">{formatDate(record.date)}</p>
        <AttendanceBadge status={record.status} />
      </div>
      <p className="mb-2 text-xs text-muted-foreground">{siteName(record)}</p>
      <dl className="grid grid-cols-3 gap-2 text-xs">
        <Figure label="OT Hours" value={otHours(record)} />
        <Figure label="Man-days" value={formatIndianNumber(getManDays(record.status), "0")} />
        <Figure label="Wage" value={wage(record)} />
      </dl>
      {record.note ? <p className="mt-2 text-xs">{record.note}</p> : null}
    </div>
  );

  const emptyReport = rangeError
    ? {
        title: "Choose a valid date range",
        description:
          "The report will appear once the date range is valid and no longer than one year.",
      }
    : noLabourersSelected
      ? {
          title: "No labourers selected",
          description: "Select one or more labourers above to view their attendance totals.",
        }
      : !hasReportRows
        ? {
            title: "No attendance found",
            description:
              "There are no attendance records for the selected dates, site and labourers.",
          }
        : null;

  return (
    <div>
      <PageHeader
        title="Attendance Reports"
        description="Review attendance totals, overtime and estimated wages for a date range."
        actions={
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={
              loading ||
              Boolean(error) ||
              Boolean(rangeError) ||
              noLabourersSelected ||
              !hasReportRows
            }
          >
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <Card className="mb-4 gap-4 px-3 md:px-4">
        <div className="flex flex-wrap items-start gap-4">
          <FormField
            label="From"
            required
            error={from ? undefined : "From date is required"}
            className="sm:w-44"
          >
            <DateInput value={from} max={today} onChange={setFrom} />
          </FormField>

          <FormField
            label="To"
            required
            error={!to ? "To date is required" : undefined}
            className="sm:w-44"
          >
            <DateInput value={to} max={today} onChange={setTo} />
          </FormField>

          <FormField label="Site" className="sm:w-60">
            <NativeSelect value={siteId} onChange={(event) => setSiteId(event.target.value)}>
              <NativeSelectOption value="">All sites</NativeSelectOption>
              {sitesState.sites.map((site) => (
                <NativeSelectOption key={site.id} value={site.id}>
                  {site.name}
                  {!site.is_active ? " (inactive)" : ""}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
        </div>

        {rangeError ? <Notice tone="error">{rangeError}</Notice> : null}

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Labourers{" "}
              <span className="font-normal text-muted-foreground">
                ({effectiveSelectedIds.length} of {allLabourerIds.length} selected)
              </span>
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedLabourerIds(null)}
                disabled={labourersState.labourers.length === 0}
              >
                Select all
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedLabourerIds([])}
                disabled={labourersState.labourers.length === 0}
              >
                Clear
              </Button>
            </div>
          </div>

          {labourersState.loading ? (
            <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
              <Spinner />
              Loading labourers...
            </div>
          ) : labourersState.labourers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No labourers found. Add labourers to filter attendance reports.
            </p>
          ) : (
            <div className="grid max-h-42 gap-2.5 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {labourersState.labourers.map((labourer) => (
                <Checkbox
                  key={labourer.id}
                  checked={
                    selectedLabourerIds === null || selectedLabourerIds.includes(labourer.id)
                  }
                  onChange={() => toggleLabourer(labourer.id)}
                  label={`${labourer.name}${!labourer.is_active ? " (inactive)" : ""}`}
                />
              ))}
            </div>
          )}
        </div>
      </Card>

      {error || sitesState.error || labourersState.error ? (
        <Card>
          <ErrorState
            message={error ?? sitesState.error ?? labourersState.error ?? "Could not load report."}
            onRetry={() => {
              if (error) {
                setError(null);
                setReloadToken((token) => token + 1);
              }
              if (sitesState.error) void sitesState.reload();
              if (labourersState.error) void labourersState.reload();
            }}
          />
        </Card>
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Man-days"
              value={formatIndianNumber(totals.manDays, "0")}
              helper={`${totals.markedDays} marked day${totals.markedDays === 1 ? "" : "s"}`}
              icon={<CalendarDays size={18} />}
              loading={loading}
            />
            <StatCard
              label="Attendance %"
              value={`${overallAttendance.toFixed(1)}%`}
              helper="Man-days divided by marked days"
              loading={loading}
            />
            <StatCard
              label="Overtime Hours"
              value={formatIndianNumber(totals.overtimeHours, "0")}
              helper="Total overtime hours in range"
              loading={loading}
            />
            <StatCard
              label="Estimated Wages"
              value={formatCurrency(Math.round(totals.estimatedWages))}
              helper="Present, half-day and overtime"
              icon={<Wallet size={18} />}
              loading={loading}
            />
          </div>

          {!loading && emptyReport ? (
            <Card>
              <EmptyState {...emptyReport} />
            </Card>
          ) : (
            <>
              {/* Phones show cards, which have no column headers to sort by. */}
              <div className="mb-3 flex gap-2 md:hidden">
                <NativeSelect
                  aria-label="Sort by"
                  value={sortKey}
                  onChange={(event) => handleSort(event.target.value as SortKey)}
                >
                  {Object.entries(SORT_LABELS).map(([key, label]) => (
                    <NativeSelectOption key={key} value={key}>
                      Sort by {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Reverse sort order"
                  onClick={() => handleSort(sortKey)}
                >
                  {sortDirection === "asc" ? (
                    <ArrowUp aria-hidden="true" />
                  ) : (
                    <ArrowDown aria-hidden="true" />
                  )}
                </Button>
              </div>
              <DataTable
                columns={summaryColumns}
                rows={pagedSummaries}
                getRowKey={(summary) => summary.labourerId}
                loading={loading}
                loadingLabel="Loading report..."
                tableMinWidth="900px"
                sort={{
                  key: sortKey,
                  direction: sortDirection,
                  onSort: (key) => handleSort(key as SortKey),
                }}
                renderMobileCard={renderSummaryCard}
                pagination={
                  <Pagination
                    page={summaryPagination.page}
                    pageCount={summaryPagination.pageCount}
                    pageSize={summaryPagination.pageSize}
                    totalItems={summaryPagination.totalItems}
                    startIndex={summaryPagination.startIndex}
                    endIndex={summaryPagination.endIndex}
                    itemLabel="labourers"
                    onPageChange={summaryPagination.setPage}
                    onPageSizeChange={summaryPagination.setPageSize}
                  />
                }
              />
            </>
          )}
        </>
      )}

      <Modal
        open={drillSummary !== null}
        onOpenChange={(open) => {
          if (!open) setDrillLabourerId(null);
        }}
        title={drillSummary ? `${drillSummary.name} · day-by-day` : "Day-by-day"}
        size="xl"
      >
        {drillSummary ? (
          <div>
            <div className="mb-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <p>
                Marked days: <strong>{drillSummary.markedDays}</strong>
              </p>
              <p>
                Man-days: <strong>{formatIndianNumber(drillSummary.manDays, "0")}</strong>
              </p>
              <p>
                Est. wages:{" "}
                <strong>{formatCurrency(Math.round(drillSummary.estimatedWages))}</strong>
              </p>
            </div>
            <DataTable
              columns={drillColumns}
              rows={pagedDrillRecords}
              getRowKey={(record) => record.id}
              tableMinWidth="640px"
              renderMobileCard={renderDrillCard}
              pagination={
                <Pagination
                  page={drillPagination.page}
                  pageCount={drillPagination.pageCount}
                  pageSize={drillPagination.pageSize}
                  totalItems={drillPagination.totalItems}
                  startIndex={drillPagination.startIndex}
                  endIndex={drillPagination.endIndex}
                  itemLabel="days"
                  onPageChange={drillPagination.setPage}
                  onPageSizeChange={drillPagination.setPageSize}
                />
              }
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
