import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Flex,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  Download,
  Wallet,
} from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { usePagination } from "../../../core/hooks/pagination";
import { EmptyState } from "../../../core/ui/EmptyState";
import { Pagination } from "../../../core/ui/Pagination";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { PageHeader } from "../../../core/ui/PageHeader";
import { StatCard } from "../../../core/ui/StatCard";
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

function SortHeader({
  label,
  sortKey,
  activeKey,
  direction,
  align = "left",
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: "asc" | "desc";
  align?: "left" | "right";
  onSort: (key: SortKey) => void;
}) {
  const active = activeKey === sortKey;
  return (
    <Button
      variant="ghost"
      size="xs"
      px={1}
      h="auto"
      fontWeight="600"
      color={active ? "blue.700" : "gray.700"}
      onClick={() => onSort(sortKey)}
      justifyContent={align === "right" ? "flex-end" : "flex-start"}
      w="100%"
    >
      {label}
      {active ? (
        direction === "asc" ? (
          <ArrowUp size={12} />
        ) : (
          <ArrowDown size={12} />
        )
      ) : (
        <ArrowUpDown size={12} opacity={0.45} />
      )}
    </Button>
  );
}

function StatusBadge({ status }: { status: AttendanceExportRow["status"] }) {
  const option = ATTENDANCE_STATUS_OPTIONS.find((item) => item.value === status);
  return (
    <Box
      as="span"
      display="inline-block"
      px={2}
      py={0.5}
      rounded="full"
      fontSize="xs"
      fontWeight="600"
      bg={option?.bg ?? "#e2e8f0"}
      color={option?.color ?? "#475569"}
      whiteSpace="nowrap"
    >
      {ATTENDANCE_STATUS_LABELS[status]}
    </Box>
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

  return (
    <Box>
      <PageHeader
        title="Attendance Reports"
        description="Review attendance totals, overtime and estimated wages for a date range."
        actions={
          <Button
            size="sm"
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
            <Download size={15} />
            Export CSV
          </Button>
        }
      />

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }} mb={4}>
        <Flex gap={4} wrap="wrap" align="flex-start">
          <Box minW={{ base: "100%", sm: "160px" }} flex={{ base: "1", md: "0 1 180px" }}>
            <FormField label="From" required error={from ? undefined : "From date is required"}>
              <input
                type="date"
                value={from}
                max={today}
                onChange={(event) => setFrom(event.target.value)}
                style={{
                  width: "100%",
                  height: "36px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e0",
                  padding: "0 10px",
                  background: "white",
                  fontSize: "14px",
                }}
              />
            </FormField>
          </Box>

          <Box minW={{ base: "100%", sm: "160px" }} flex={{ base: "1", md: "0 1 180px" }}>
            <FormField label="To" required error={!to ? "To date is required" : undefined}>
              <input
                type="date"
                value={to}
                max={today}
                onChange={(event) => setTo(event.target.value)}
                style={{
                  width: "100%",
                  height: "36px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e0",
                  padding: "0 10px",
                  background: "white",
                  fontSize: "14px",
                }}
              />
            </FormField>
          </Box>

          <Box minW={{ base: "100%", sm: "200px" }} flex={{ base: "1", md: "0 1 240px" }}>
            <FormField label="Site">
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={siteId}
                  onChange={(event) => setSiteId(event.target.value)}
                  h="36px"
                >
                  <option value="">All sites</option>
                  {sitesState.sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}
                      {!site.is_active ? " (inactive)" : ""}
                    </option>
                  ))}
                </NativeSelect.Field>
              </NativeSelect.Root>
            </FormField>
          </Box>
        </Flex>

        {rangeError ? (
          <Box mt={3} bg="#fff5f5" border="1px solid" borderColor="#fecaca" rounded="md" px={3} py={2}>
            <Text fontSize="sm" color="red.700">
              {rangeError}
            </Text>
          </Box>
        ) : null}

        <Box mt={4}>
          <Flex justify="space-between" align="center" gap={2} wrap="wrap" mb={2}>
            <Text fontSize="sm" fontWeight="600" color="gray.700">
              Labourers{" "}
              <Text as="span" fontWeight="400" color="gray.500">
                ({effectiveSelectedIds.length} of {allLabourerIds.length} selected)
              </Text>
            </Text>
            <Flex gap={2}>
              <Button
                size="xs"
                variant="outline"
                onClick={() => setSelectedLabourerIds(null)}
                disabled={labourersState.labourers.length === 0}
              >
                Select all
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => setSelectedLabourerIds([])}
                disabled={labourersState.labourers.length === 0}
              >
                Clear
              </Button>
            </Flex>
          </Flex>

          {labourersState.loading ? (
            <Flex align="center" gap={2} color="gray.500" fontSize="sm" py={2}>
              <Spinner size="xs" />
              Loading labourers...
            </Flex>
          ) : labourersState.labourers.length === 0 ? (
            <Text fontSize="sm" color="gray.500">
              No labourers found. Add labourers to filter attendance reports.
            </Text>
          ) : (
            <Box
              border="1px solid"
              borderColor="gray.200"
              rounded="md"
              p={2}
              maxH="168px"
              overflowY="auto"
            >
              <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} gap={1.5}>
                {labourersState.labourers.map((labourer) => (
                  <label
                    key={labourer.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      cursor: "pointer",
                      fontSize: "13px",
                      padding: "4px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={
                        selectedLabourerIds === null || selectedLabourerIds.includes(labourer.id)
                      }
                      onChange={() => toggleLabourer(labourer.id)}
                    />
                    <span>
                      {labourer.name}
                      {!labourer.is_active ? " (inactive)" : ""}
                    </span>
                  </label>
                ))}
              </SimpleGrid>
            </Box>
          )}
        </Box>
      </Box>

      {error || sitesState.error || labourersState.error ? (
        <Box bg="white" rounded="md" shadow="sm" p={4}>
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
        </Box>
      ) : (
        <>
          <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap={4} mb={4}>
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
          </SimpleGrid>

          <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
            {loading ? (
              <Flex justify="center" align="center" gap={2} py={10} color="gray.500">
                <Spinner size="sm" />
                <Text fontSize="sm">Loading report...</Text>
              </Flex>
            ) : rangeError ? (
              <EmptyState
                title="Choose a valid date range"
                description="The report will appear once the date range is valid and no longer than one year."
              />
            ) : noLabourersSelected ? (
              <EmptyState
                title="No labourers selected"
                description="Select one or more labourers above to view their attendance totals."
              />
            ) : !hasReportRows ? (
              <EmptyState
                title="No attendance found"
                description="There are no attendance records for the selected dates, site and labourers."
              />
            ) : (
              <Box w="100%">
                <Box
                  overflowX="auto"
                  w="100%"
                  border="1px solid"
                  borderColor="gray.200"
                  rounded="md"
                >
                  <Table.Root size="sm" minW="900px" bg="white">
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader
                        aria-sort={
                          sortKey === "name"
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <SortHeader
                          label="Labourer"
                          sortKey="name"
                          activeKey={sortKey}
                          direction={sortDirection}
                          onSort={handleSort}
                        />
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Marked</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Present</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Absent</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Half-day</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Overtime</Table.ColumnHeader>
                      <Table.ColumnHeader
                        textAlign="right"
                        aria-sort={
                          sortKey === "overtimeHours"
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <SortHeader
                          label="OT Hours"
                          sortKey="overtimeHours"
                          activeKey={sortKey}
                          direction={sortDirection}
                          align="right"
                          onSort={handleSort}
                        />
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        textAlign="right"
                        aria-sort={
                          sortKey === "manDays"
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <SortHeader
                          label="Man-days"
                          sortKey="manDays"
                          activeKey={sortKey}
                          direction={sortDirection}
                          align="right"
                          onSort={handleSort}
                        />
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        textAlign="right"
                        aria-sort={
                          sortKey === "attendancePercent"
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <SortHeader
                          label="Attendance %"
                          sortKey="attendancePercent"
                          activeKey={sortKey}
                          direction={sortDirection}
                          align="right"
                          onSort={handleSort}
                        />
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        textAlign="right"
                        aria-sort={
                          sortKey === "estimatedWages"
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <SortHeader
                          label="Est. Wages"
                          sortKey="estimatedWages"
                          activeKey={sortKey}
                          direction={sortDirection}
                          align="right"
                          onSort={handleSort}
                        />
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">Days</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {pagedSummaries.map((summary) => (
                      <Table.Row key={summary.labourerId}>
                        <Table.Cell fontWeight="600" color="gray.800" whiteSpace="nowrap">
                          {summary.name}
                        </Table.Cell>
                        <Table.Cell textAlign="right">{summary.markedDays}</Table.Cell>
                        <Table.Cell textAlign="right">{summary.present}</Table.Cell>
                        <Table.Cell textAlign="right">{summary.absent}</Table.Cell>
                        <Table.Cell textAlign="right">{summary.halfDays}</Table.Cell>
                        <Table.Cell textAlign="right">{summary.overtimeDays}</Table.Cell>
                        <Table.Cell textAlign="right">
                          {formatIndianNumber(summary.overtimeHours, "0")}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          {formatIndianNumber(summary.manDays, "0")}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          {summary.attendancePercent.toFixed(1)}%
                        </Table.Cell>
                        <Table.Cell textAlign="right" whiteSpace="nowrap">
                          {formatCurrency(Math.round(summary.estimatedWages))}
                        </Table.Cell>
                        <Table.Cell textAlign="right">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => setDrillLabourerId(summary.labourerId)}
                            disabled={summary.records.length === 0}
                          >
                            View
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                    </Table.Body>
                  </Table.Root>
                </Box>
                <Box mt={3}>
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
                </Box>
              </Box>
            )}
          </Box>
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
          <Box>
            <Flex gap={4} wrap="wrap" mb={3} fontSize="sm" color="gray.600">
              <Text>
                Marked days: <strong>{drillSummary.markedDays}</strong>
              </Text>
              <Text>
                Man-days: <strong>{formatIndianNumber(drillSummary.manDays, "0")}</strong>
              </Text>
              <Text>
                Est. wages:{" "}
                <strong>{formatCurrency(Math.round(drillSummary.estimatedWages))}</strong>
              </Text>
            </Flex>
            <Box w="100%">
              <Box
                overflowX="auto"
                w="100%"
                border="1px solid"
                borderColor="gray.200"
                rounded="md"
              >
                <Table.Root size="sm" bg="white" minW="640px">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Date</Table.ColumnHeader>
                    <Table.ColumnHeader>Site</Table.ColumnHeader>
                    <Table.ColumnHeader>Status</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">OT Hours</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">Man-days</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">Wage</Table.ColumnHeader>
                    <Table.ColumnHeader>Note</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {pagedDrillRecords.map((record) => (
                    <Table.Row key={record.id}>
                      <Table.Cell whiteSpace="nowrap">{formatDate(record.date)}</Table.Cell>
                      <Table.Cell>{siteNameById.get(record.site_id) ?? "Unknown site"}</Table.Cell>
                      <Table.Cell>
                        <StatusBadge status={record.status} />
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        {record.status === "overtime"
                          ? formatIndianNumber(record.overtime_hours, "0")
                          : "-"}
                      </Table.Cell>
                      <Table.Cell textAlign="right">
                        {formatIndianNumber(getManDays(record.status), "0")}
                      </Table.Cell>
                      <Table.Cell textAlign="right" whiteSpace="nowrap">
                        {formatCurrency(
                          Math.round(getDayWage(record, drillSummary.dailyWage))
                        )}
                      </Table.Cell>
                      <Table.Cell color="gray.600">{record.note || "-"}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
                </Table.Root>
              </Box>
              <Box mt={3}>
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
              </Box>
            </Box>
          </Box>
        ) : null}
      </Modal>
    </Box>
  );
}
