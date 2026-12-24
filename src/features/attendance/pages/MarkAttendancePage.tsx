import { useCallback, useEffect, useMemo, useState } from "react";
import { useBlocker } from "react-router-dom";
import {
  Box,
  Button,
  Flex,
  NativeSelect,
  Spinner,
  Table,
  Text,
} from "@chakra-ui/react";
import { CheckCheck, Eraser, Save } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { PageHeader } from "../../../core/ui/PageHeader";
import { useToast } from "../../../core/ui/toaster/useToast";
import { formatDate, toISODate } from "../../../core/utils/format";
import { listAttendanceForDate, saveAttendanceSheet } from "../api";
import { AttendanceStatusSelector } from "../components/AttendanceStatusSelector";
import { useAttendanceSites, useLabourers } from "../hooks";
import type { AttendanceStatus } from "../types";
import { buildAttendanceSavePlan } from "../utils";

interface MarkRow {
  labourerId: string;
  name: string;
  trade: string | null;
  dailyWage: number;
  status: AttendanceStatus | "";
  overtimeHours: string;
  note: string;
  existing: boolean;
}

type PendingChange =
  | { type: "date"; value: string }
  | { type: "site"; value: string };

function validateOvertime(value: string): string | undefined {
  if (!value.trim()) return "Enter overtime hours";
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours <= 0) return "Hours must be greater than 0";
  if (hours > 16) return "Hours cannot exceed 16";
  return undefined;
}

export default function MarkAttendancePage() {
  const toast = useToast();
  const today = useMemo(() => toISODate(new Date()), []);

  const sitesState = useAttendanceSites();
  const labourersState = useLabourers();

  const [date, setDate] = useState(today);
  const [siteId, setSiteId] = useState("");
  const [rows, setRows] = useState<MarkRow[]>([]);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [dateError, setDateError] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);

  useEffect(() => {
    if (!siteId) return;
    let active = true;

    const load = async () => {
      setSheetLoading(true);
      setSheetError(null);
      try {
        const existing = await listAttendanceForDate(date);
        if (!active) return;
        const existingMap = new Map(existing.map((record) => [record.labourer_id, record]));
        const siteLabourers = labourersState.labourers
          .filter((labourer) => labourer.is_active && labourer.site_id === siteId)
          .sort((a, b) => a.name.localeCompare(b.name));

        const nextRows: MarkRow[] = siteLabourers.map((labourer) => {
          const record = existingMap.get(labourer.id);
          return {
            labourerId: labourer.id,
            name: labourer.name,
            trade: labourer.trade,
            dailyWage: labourer.daily_wage,
            status: record?.status ?? "",
            overtimeHours:
              record && record.status === "overtime" ? String(record.overtime_hours) : "",
            note: record?.note ?? "",
            existing: Boolean(record),
          };
        });
        setRows(nextRows);
        setDirty(false);
        setRowErrors({});
      } catch (err) {
        if (active) setSheetError(getErrorMessage(err, "Could not load attendance for this date."));
      } finally {
        if (active) setSheetLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [date, siteId, labourersState.labourers, reloadToken]);

  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      `${currentLocation.pathname}${currentLocation.search}` !==
        `${nextLocation.pathname}${nextLocation.search}`
  );

  const hasUnsavedChanges = dirty;

  const updateRow = useCallback(
    (labourerId: string, patch: Partial<MarkRow>) => {
      setRows((current) =>
        current.map((row) => (row.labourerId === labourerId ? { ...row, ...patch } : row))
      );
      setDirty(true);
      setRowErrors((current) => {
        if (!current[labourerId]) return current;
        const next = { ...current };
        delete next[labourerId];
        return next;
      });
    },
    []
  );

  const handleStatusChange = (labourerId: string, status: AttendanceStatus | "") => {
    setRows((current) =>
      current.map((row) => {
        if (row.labourerId !== labourerId) return row;
        const overtimeHours =
          status === "overtime"
            ? row.status === "overtime"
              ? row.overtimeHours
              : ""
            : "";
        return { ...row, status, overtimeHours };
      })
    );
    setDirty(true);
    setRowErrors((current) => {
      if (!current[labourerId]) return current;
      const next = { ...current };
      delete next[labourerId];
      return next;
    });
  };

  const applyPendingChange = () => {
    if (!pendingChange) return;
    if (pendingChange.type === "date") setDate(pendingChange.value);
    else setSiteId(pendingChange.value);
    setPendingChange(null);
    setDirty(false);
    setSheetError(null);
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    if (nextDate > today) {
      setDateError("Date cannot be in the future");
      return;
    }
    setDateError(null);
    if (nextDate === date) return;
    if (hasUnsavedChanges) {
      setPendingChange({ type: "date", value: nextDate });
      return;
    }
    setDate(nextDate);
    setDirty(false);
  };

  const handleSiteChange = (nextSiteId: string) => {
    if (nextSiteId === siteId) return;
    if (hasUnsavedChanges) {
      setPendingChange({ type: "site", value: nextSiteId });
      return;
    }
    setSiteId(nextSiteId);
    setDirty(false);
  };

  const handleMarkAllPresent = () => {
    setRows((current) =>
      current.map((row) => ({ ...row, status: "present", overtimeHours: "" }))
    );
    setRowErrors({});
    setDirty(true);
  };

  const handleClear = () => {
    setRows((current) =>
      current.map((row) => ({ ...row, status: "", overtimeHours: "", note: "" }))
    );
    setRowErrors({});
    setDirty(true);
  };

  const counts = rows.reduce(
    (acc, row) => {
      if (row.status) acc[row.status] += 1;
      return acc;
    },
    { present: 0, absent: 0, half_day: 0, overtime: 0 }
  );

  const unmarkedCount = rows.filter((row) => !row.status).length;

  const handleSave = async () => {
    if (!siteId) return;
    const errors: Record<string, string> = {};
    rows.forEach((row) => {
      if (row.status === "overtime") {
        const error = validateOvertime(row.overtimeHours);
        if (error) errors[row.labourerId] = error;
      }
    });
    if (Object.keys(errors).length > 0) {
      setRowErrors(errors);
      toast({
        title: "Check overtime hours",
        description: "Enter valid overtime hours (0–16) for every overtime row.",
        status: "error",
      });
      return;
    }

    const plan = buildAttendanceSavePlan(rows, siteId, date);

    if (plan.rows.length === 0 && plan.deleteLabourerIds.length === 0) {
      toast({
        title: "Nothing to save",
        description: "Mark at least one labourer before saving.",
        status: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      await saveAttendanceSheet({
        date,
        siteId,
        rows: plan.rows,
        deleteLabourerIds: plan.deleteLabourerIds,
      });
      setDirty(false);
      setRows((current) =>
        current.map((row) => ({
          ...row,
          existing: row.status !== "",
        }))
      );
      const savedCount = plan.rows.length;
      const clearedCount = plan.deleteLabourerIds.length;
      toast({
        title: savedCount > 0 ? "Attendance saved" : "Attendance cleared",
        description:
          savedCount > 0
            ? `${savedCount} ${savedCount === 1 ? "record" : "records"} saved${
                clearedCount > 0 ? `, ${clearedCount} cleared` : ""
              } for ${formatDate(date)}.`
            : `${clearedCount} saved ${clearedCount === 1 ? "record" : "records"} cleared for ${formatDate(date)}.`,
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Could not save attendance",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const activeSites = sitesState.sites.filter((site) => site.is_active);
  const selectedSite = sitesState.sites.find((site) => site.id === siteId);

  return (
    <Box>
      <PageHeader
        title="Mark Attendance"
        description="Choose a date and site, then mark each labourer. Saving again updates that day."
      />

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }} mb={4}>
        <Flex gap={4} wrap="wrap" align="flex-end">
          <Box minW={{ base: "100%", sm: "180px" }} flex={{ base: "1", md: "0 1 190px" }}>
            <FormField label="Date" required error={dateError ?? undefined}>
              <input
                type="date"
                value={date}
                max={today}
                onChange={(event) => handleDateChange(event.target.value)}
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

          <Box minW={{ base: "100%", sm: "220px" }} flex={{ base: "1", md: "0 1 240px" }}>
            <FormField label="Site" required>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={siteId}
                  onChange={(event) => handleSiteChange(event.target.value)}
                >
                  <option value="">Select site</option>
                  {activeSites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}
                    </option>
                  ))}
                </NativeSelect.Field>
              </NativeSelect.Root>
            </FormField>
          </Box>

          <Flex gap={2} wrap="wrap" ml={{ base: 0, md: "auto" }}>
            <Button
              size="sm"
              variant="outline"
              onClick={handleMarkAllPresent}
              disabled={!siteId || sheetLoading || rows.length === 0}
            >
              <CheckCheck size={15} />
              Mark all present
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleClear}
              disabled={!siteId || sheetLoading || rows.length === 0}
            >
              <Eraser size={15} />
              Clear
            </Button>
            <Button
              size="sm"
              colorPalette="blue"
              onClick={() => void handleSave()}
              loading={saving}
              disabled={!siteId || sheetLoading || rows.length === 0}
            >
              <Save size={15} />
              Save Attendance
            </Button>
          </Flex>
        </Flex>

        {dateError ? (
          <Text fontSize="xs" color="red.600" mt={2}>
            {dateError}
          </Text>
        ) : null}

        {sitesState.error ? (
          <Box mt={3}>
            <ErrorState message={sitesState.error} onRetry={() => void sitesState.reload()} compact />
          </Box>
        ) : null}
      </Box>

      {!siteId ? (
        <Box bg="white" rounded="md" shadow="sm" p={4}>
          {sitesState.loading ? (
            <Flex justify="center" py={8}>
              <Spinner />
            </Flex>
          ) : activeSites.length === 0 ? (
            <EmptyState
              title="No active sites"
              description="Add or activate a site on the Sites page before marking attendance."
            />
          ) : (
            <EmptyState
              title="Choose a site to begin"
              description="Only active labourers assigned to the selected site are shown."
            />
          )}
        </Box>
      ) : sheetError ? (
        <Box bg="white" rounded="md" shadow="sm" p={4}>
          <ErrorState
            message={sheetError}
            onRetry={() => {
              setSheetError(null);
              setReloadToken((token) => token + 1);
            }}
          />
        </Box>
      ) : sheetLoading || labourersState.loading ? (
        <Box bg="white" rounded="md" shadow="sm" p={4}>
          <Flex justify="center" align="center" gap={2} py={8} color="gray.500">
            <Spinner size="sm" />
            <Text fontSize="sm">Loading attendance sheet...</Text>
          </Flex>
        </Box>
      ) : rows.length === 0 ? (
        <Box bg="white" rounded="md" shadow="sm" p={4}>
          <EmptyState
            title="No active labourers at this site"
            description={`Add labourers assigned to ${selectedSite?.name ?? "this site"} on the Labourers tab.`}
          />
        </Box>
      ) : (
        <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
          <Flex justify="space-between" align="center" gap={2} wrap="wrap" mb={3}>
            <Text fontSize="sm" color="gray.600">
              {formatDate(date)} · {selectedSite?.name ?? "Site"} · {rows.length} labourers
            </Text>
            <Flex gap={3} wrap="wrap" fontSize="xs" color="gray.600">
              <Text>Present: {counts.present}</Text>
              <Text>Absent: {counts.absent}</Text>
              <Text>Half-day: {counts.half_day}</Text>
              <Text>Overtime: {counts.overtime}</Text>
              <Text color={unmarkedCount > 0 ? "#b45309" : "gray.600"}>
                Unmarked: {unmarkedCount}
              </Text>
            </Flex>
          </Flex>

          <Box
            display={{ base: "none", md: "block" }}
            overflowX="auto"
            w="100%"
            border="1px solid"
            borderColor="gray.200"
            rounded="md"
          >
            <Table.Root size="sm" bg="white">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Labourer</Table.ColumnHeader>
                  <Table.ColumnHeader>Trade</Table.ColumnHeader>
                  <Table.ColumnHeader>Daily Wage</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader>Note</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {rows.map((row) => (
                  <Table.Row key={row.labourerId} verticalAlign="top">
                    <Table.Cell>
                      <Text fontWeight="600" color="gray.800">
                        {row.name}
                      </Text>
                      {row.existing ? (
                        <Text fontSize="xs" color="green.600">
                          Already marked
                        </Text>
                      ) : null}
                    </Table.Cell>
                    <Table.Cell color="gray.600">{row.trade || "-"}</Table.Cell>
                    <Table.Cell>₹{row.dailyWage}</Table.Cell>
                    <Table.Cell minW="260px">
                      <AttendanceStatusSelector
                        status={row.status}
                        overtimeHours={row.overtimeHours}
                        error={rowErrors[row.labourerId]}
                        onStatusChange={(status) => handleStatusChange(row.labourerId, status)}
                        onOvertimeHoursChange={(value) =>
                          updateRow(row.labourerId, { overtimeHours: value })
                        }
                      />
                    </Table.Cell>
                    <Table.Cell minW="160px">
                      <input
                        type="text"
                        value={row.note}
                        placeholder="Optional note"
                        onChange={(event) =>
                          updateRow(row.labourerId, { note: event.target.value })
                        }
                        style={{
                          width: "100%",
                          height: "30px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e0",
                          padding: "0 8px",
                          fontSize: "13px",
                        }}
                      />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>

          <Box display={{ base: "flex", md: "none" }} flexDirection="column" gap={3}>
            {rows.map((row) => (
              <Box
                key={row.labourerId}
                border="1px solid"
                borderColor="gray.200"
                rounded="md"
                p={3}
              >
                <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                  <Box>
                    <Text fontWeight="700" color="gray.800">
                      {row.name}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {row.trade || "No trade"} · ₹{row.dailyWage}/day
                    </Text>
                  </Box>
                  {row.existing ? (
                    <Text fontSize="xs" color="green.600" whiteSpace="nowrap">
                      Already marked
                    </Text>
                  ) : null}
                </Flex>
                <AttendanceStatusSelector
                  status={row.status}
                  overtimeHours={row.overtimeHours}
                  error={rowErrors[row.labourerId]}
                  onStatusChange={(status) => handleStatusChange(row.labourerId, status)}
                  onOvertimeHoursChange={(value) =>
                    updateRow(row.labourerId, { overtimeHours: value })
                  }
                />
                <input
                  type="text"
                  value={row.note}
                  placeholder="Optional note"
                  onChange={(event) => updateRow(row.labourerId, { note: event.target.value })}
                  style={{
                    width: "100%",
                    height: "34px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e0",
                    padding: "0 8px",
                    fontSize: "13px",
                    marginTop: "10px",
                  }}
                />
              </Box>
            ))}
          </Box>
        </Box>
      )}

      <ConfirmDialog
        open={pendingChange !== null}
        onOpenChange={(open) => {
          if (!open) setPendingChange(null);
        }}
        title="Discard unsaved attendance changes?"
        description="Changing the date or site will discard changes you have not saved yet."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => applyPendingChange()}
        onCancel={() => setPendingChange(null)}
      />

      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
        title="Leave with unsaved changes?"
        description="Your attendance changes have not been saved. If you leave now they will be lost."
        confirmLabel="Leave page"
        cancelLabel="Stay"
        tone="danger"
        onConfirm={() => {
          if (blocker.state === "blocked") blocker.proceed();
        }}
      />
    </Box>
  );
}
