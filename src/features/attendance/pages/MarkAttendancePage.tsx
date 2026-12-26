import { useCallback, useEffect, useMemo, useState } from "react";
import { useBlocker } from "react-router-dom";
import { CheckCheck, Eraser, Save } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { DateInput } from "../../../core/ui/DateInput";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/primitives/button";
import { Card } from "../../../core/ui/primitives/card";
import { Input } from "../../../core/ui/primitives/input";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { Spinner } from "../../../core/ui/primitives/spinner";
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

  const renderNote = (row: MarkRow) => (
    <Input
      value={row.note}
      placeholder="Optional note"
      aria-label={`Note for ${row.name}`}
      onChange={(event) => updateRow(row.labourerId, { note: event.target.value })}
    />
  );

  const renderStatus = (row: MarkRow) => (
    <AttendanceStatusSelector
      status={row.status}
      overtimeHours={row.overtimeHours}
      error={rowErrors[row.labourerId]}
      onStatusChange={(status) => handleStatusChange(row.labourerId, status)}
      onOvertimeHoursChange={(value) => updateRow(row.labourerId, { overtimeHours: value })}
    />
  );

  const columns: DataTableColumn<MarkRow>[] = [
    {
      key: "name",
      header: "Labourer",
      render: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          {row.existing ? <p className="text-xs text-success">Already marked</p> : null}
        </div>
      ),
    },
    {
      key: "trade",
      header: "Trade",
      render: (row) => <span className="text-muted-foreground">{row.trade || "-"}</span>,
    },
    { key: "wage", header: "Daily Wage", render: (row) => `₹${row.dailyWage}` },
    {
      key: "status",
      header: "Status",
      render: (row) => <div className="min-w-92">{renderStatus(row)}</div>,
    },
    { key: "note", header: "Note", width: "220px", render: renderNote },
  ];

  const renderMobileCard = (row: MarkRow) => (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            {row.trade || "No trade"} · ₹{row.dailyWage}/day
          </p>
        </div>
        {row.existing ? (
          <span className="text-xs whitespace-nowrap text-success">Already marked</span>
        ) : null}
      </div>
      {renderStatus(row)}
      {renderNote(row)}
    </div>
  );

  const actionsDisabled = !siteId || sheetLoading || rows.length === 0;

  return (
    <div>
      <PageHeader
        title="Mark Attendance"
        description="Choose a date and site, then mark each labourer. Saving again updates that day."
      />

      <Card className="mb-4 gap-3 px-3 md:px-4">
        <div className="flex flex-wrap items-end gap-4">
          <FormField
            label="Date"
            required
            error={dateError ?? undefined}
            className="sm:w-48"
          >
            <DateInput value={date} max={today} clearable={false} onChange={handleDateChange} />
          </FormField>

          <FormField label="Site" required className="sm:w-60">
            <NativeSelect value={siteId} onChange={(event) => handleSiteChange(event.target.value)}>
              <NativeSelectOption value="">Select site</NativeSelectOption>
              {activeSites.map((site) => (
                <NativeSelectOption key={site.id} value={site.id}>
                  {site.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>

          <div className="flex flex-wrap gap-2 md:ml-auto">
            <Button variant="outline" onClick={handleMarkAllPresent} disabled={actionsDisabled}>
              <CheckCheck aria-hidden="true" />
              Mark all present
            </Button>
            <Button variant="outline" onClick={handleClear} disabled={actionsDisabled}>
              <Eraser aria-hidden="true" />
              Clear
            </Button>
            <Button onClick={() => void handleSave()} loading={saving} disabled={actionsDisabled}>
              <Save aria-hidden="true" />
              Save Attendance
            </Button>
          </div>
        </div>

        {sitesState.error ? (
          <ErrorState message={sitesState.error} onRetry={() => void sitesState.reload()} compact />
        ) : null}
      </Card>

      {!siteId ? (
        <Card>
          {sitesState.loading ? (
            <div className="flex justify-center py-8">
              <Spinner className="size-6" />
            </div>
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
        </Card>
      ) : sheetError ? (
        <Card>
          <ErrorState
            message={sheetError}
            onRetry={() => {
              setSheetError(null);
              setReloadToken((token) => token + 1);
            }}
          />
        </Card>
      ) : sheetLoading || labourersState.loading ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
            <Spinner />
            Loading attendance sheet...
          </div>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            title="No active labourers at this site"
            description={`Add labourers assigned to ${selectedSite?.name ?? "this site"} on the Labourers tab.`}
          />
        </Card>
      ) : (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {formatDate(date)} · {selectedSite?.name ?? "Site"} · {rows.length} labourers
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span>Present: {counts.present}</span>
              <span>Absent: {counts.absent}</span>
              <span>Half-day: {counts.half_day}</span>
              <span>Overtime: {counts.overtime}</span>
              <span className={unmarkedCount > 0 ? "text-warning" : undefined}>
                Unmarked: {unmarkedCount}
              </span>
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.labourerId}
            tableMinWidth="900px"
            renderMobileCard={renderMobileCard}
          />
        </div>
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
    </div>
  );
}
