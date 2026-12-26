import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle,
  CloudUpload,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash,
  XCircle,
} from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { StatusBadge } from "../../../core/ui/StatusBadge";
import { Button } from "../../../core/ui/primitives/button";
import { Card } from "../../../core/ui/primitives/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../../core/ui/primitives/input-group";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { Spinner } from "../../../core/ui/primitives/spinner";
import { useToast } from "../../../core/ui/toaster/useToast";
import { downloadCsv } from "../../../core/utils/csv";
import { sanitizeReportName } from "../../../core/utils/files";
import { formatCurrency } from "../../../core/utils/format";
import {
  deleteWorkItem,
  getWorkResources,
  listWorkItems,
} from "../api";
import { WorkPreviewDialog } from "../components/WorkPreviewDialog";
import {
  aggregateResources,
  buildAllWorksReportCsv,
  buildWorkReportCsv,
} from "../services/report";
import { uploadToDrive } from "../services/drive";
import {
  getWorkStatus,
  WORK_STATUS_COLORS,
  WORK_STATUS_LABELS,
  type AggregatedResource,
  type WorkItem,
  type WorkStatus,
} from "../types";

type SyncStatus = "idle" | "syncing" | "success" | "error";
type WorkSortKey = "work_date" | "work_name" | "cost" | "final_amount";

function isWorkStatus(value: string | null): value is WorkStatus {
  return value !== null && value in WORK_STATUS_LABELS;
}

function truncate(text: string, max = 28): string {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

function WorkStatusPill({ status }: { status: WorkStatus }) {
  const colors = WORK_STATUS_COLORS[status];
  return (
    <StatusBadge bg={colors.bg} color={colors.color}>
      {WORK_STATUS_LABELS[status]}
    </StatusBadge>
  );
}

export default function WorksListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<WorkItem | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<WorkSortKey>("work_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<AggregatedResource[]>([]);
  const [previewTitle, setPreviewTitle] = useState("");
  const previewRequestRef = useRef(0);

  const statusParam = searchParams.get("status");
  const statusFilter = isWorkStatus(statusParam) ? statusParam : null;

  const setStatusFilter = useCallback(
    (nextStatus: string) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (!nextStatus || !isWorkStatus(nextStatus)) next.delete("status");
          else next.set("status", nextStatus);
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const loadWorks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listWorkItems();
      setWorks(items);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load work items."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorks();
  }, [loadWorks]);

  const filteredWorks = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = works.filter((work) => {
      if (statusFilter && getWorkStatus(work) !== statusFilter) return false;
      if (!query) return true;
      const tenderText = work.tender_id !== null ? String(work.tender_id) : "";
      return (
        work.work_name.toLowerCase().includes(query) ||
        tenderText.includes(query)
      );
    });

    return [...list].sort((a, b) => {
      let compare = 0;
      if (sortKey === "work_name") {
        compare = a.work_name.localeCompare(b.work_name);
      } else if (sortKey === "cost") {
        compare = (a.cost ?? -Infinity) - (b.cost ?? -Infinity);
      } else if (sortKey === "final_amount") {
        compare = (a.final_amount ?? -Infinity) - (b.final_amount ?? -Infinity);
      } else {
        compare = (a.work_date ?? "").localeCompare(b.work_date ?? "");
      }
      if (compare === 0) compare = a.id.localeCompare(b.id);
      return sortDirection === "asc" ? compare : -compare;
    });
  }, [works, search, statusFilter, sortKey, sortDirection]);

  const pagination = useUrlPagination({
    totalItems: filteredWorks.length,
    resetKey: `${search.trim().toLowerCase()}|${statusFilter ?? ""}|${sortKey}|${sortDirection}`,
  });

  const pagedWorks = filteredWorks.slice(
    pagination.startIndex,
    pagination.endIndex
  );

  const handleSort = useCallback(
    (key: string) => {
      const nextKey = key as WorkSortKey;
      if (nextKey === sortKey) {
        setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(nextKey);
        setSortDirection(nextKey === "work_name" ? "asc" : "desc");
      }
    },
    [sortKey]
  );

  const handleDownloadAll = async () => {
    if (works.length === 0) return;
    setDownloading(true);
    try {
      const csv = await buildAllWorksReportCsv(works);
      downloadCsv("all-work-report.csv", csv);
    } catch (err) {
      toast({
        title: "Could not build report",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadRow = async (work: WorkItem) => {
    try {
      const csv = await buildWorkReportCsv(work);
      downloadCsv(`${sanitizeReportName(work.work_name)}-report.csv`, csv);
    } catch (err) {
      toast({
        title: "Could not download report",
        description: getErrorMessage(err),
        status: "error",
      });
    }
  };

  const handleSyncToDrive = async () => {
    if (works.length === 0) return;
    setSyncStatus("syncing");
    try {
      const csv = await buildAllWorksReportCsv(works);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      await uploadToDrive(blob, "all-work-report.csv");
      setSyncStatus("success");
      toast({ title: "Synced to Google Drive", status: "success" });
      window.setTimeout(() => setSyncStatus("idle"), 3000);
    } catch (err) {
      setSyncStatus("error");
      toast({
        title: "Drive sync failed",
        description: getErrorMessage(err),
        status: "error",
      });
      window.setTimeout(() => setSyncStatus("idle"), 3000);
    }
  };

  const handlePreview = async (work: WorkItem) => {
    const requestId = previewRequestRef.current + 1;
    previewRequestRef.current = requestId;
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewTitle(work.work_name);
    setPreviewData([]);
    try {
      const rows = await getWorkResources(work.id);
      if (previewRequestRef.current !== requestId) return;
      setPreviewData(aggregateResources(rows));
    } catch (err) {
      if (previewRequestRef.current !== requestId) return;
      toast({
        title: "Could not load preview",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      if (previewRequestRef.current === requestId) {
        setPreviewLoading(false);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    try {
      await deleteWorkItem(deletingTarget.id);
      toast({ title: "Work deleted", status: "success" });
      await loadWorks();
    } catch (err) {
      toast({
        title: "Could not delete work",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setDeletingTarget(null);
    }
  };

  const hasFilters = Boolean(search.trim() || statusFilter);

  const columns: DataTableColumn<WorkItem>[] = [
    {
      key: "work_name",
      header: "Work Name",
      sortable: true,
      render: (item) => (
        <span className="font-medium" title={item.work_name}>
          {truncate(item.work_name)}
        </span>
      ),
    },
    {
      key: "tender_id",
      header: "Tender ID",
      render: (item) => item.tender_id ?? "-",
    },
    {
      key: "cost",
      header: "Cost",
      align: "right",
      sortable: true,
      render: (item) => formatCurrency(item.cost),
    },
    {
      key: "applied_difference",
      header: "Excess/Less",
      align: "right",
      render: (item) =>
        item.applied_difference !== null ? `${item.applied_difference}%` : "-",
    },
    {
      key: "final_amount",
      header: "Final Amount",
      align: "right",
      sortable: true,
      render: (item) => formatCurrency(item.final_amount),
    },
    {
      key: "work_date",
      header: "Work Date",
      sortable: true,
      render: (item) => item.work_date ?? "-",
    },
    {
      key: "validity",
      header: "Validity",
      render: (item) => (item.validity !== null ? `${item.validity} mo` : "-"),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => <WorkStatusPill status={getWorkStatus(item)} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => <div className="flex whitespace-nowrap">{renderActions(item)}</div>,
    },
  ];

  const renderActions = (item: WorkItem) => (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Preview ${item.work_name}`}
        title="Preview resources"
        onClick={() => void handlePreview(item)}
      >
        <Eye aria-hidden="true" />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Edit ${item.work_name}`}
        title="Edit"
        onClick={() => navigate(`/works/${item.id}`)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Download ${item.work_name}`}
        title="Download report"
        onClick={() => void handleDownloadRow(item)}
      >
        <Download aria-hidden="true" />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        aria-label={`Delete ${item.work_name}`}
        title="Delete"
        onClick={() => setDeletingTarget(item)}
      >
        <Trash aria-hidden="true" />
      </Button>
    </>
  );

  const renderMobileCard = (item: WorkItem) => (
    <div>
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="font-semibold break-words" title={item.work_name}>
          {item.work_name}
        </p>
        <WorkStatusPill status={getWorkStatus(item)} />
      </div>
      <dl className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <div className="flex gap-1">
          <dt className="text-muted-foreground">ID:</dt>
          <dd className="font-medium">{item.tender_id ?? "—"}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-muted-foreground">Cost:</dt>
          <dd className="font-medium tabular-nums">{formatCurrency(item.cost)}</dd>
        </div>
        {item.final_amount !== null ? (
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Final:</dt>
            <dd className="font-medium tabular-nums">{formatCurrency(item.final_amount)}</dd>
          </div>
        ) : null}
      </dl>
      <div className="flex justify-end gap-1 border-t pt-2">{renderActions(item)}</div>
    </div>
  );

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
  };

  return (
    <div>
      <PageHeader
        title="Work List"
        description="Create work orders, track resources and bills, and export reports."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void handleDownloadAll()}
              loading={downloading}
              disabled={works.length === 0}
            >
              <Download aria-hidden="true" />
              Download All
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleSyncToDrive()}
              disabled={syncStatus === "syncing" || works.length === 0}
              className={
                syncStatus === "success"
                  ? "text-success"
                  : syncStatus === "error"
                  ? "text-destructive"
                  : undefined
              }
            >
              {syncStatus === "syncing" ? <Spinner /> : null}
              {syncStatus === "success" ? <CheckCircle aria-hidden="true" /> : null}
              {syncStatus === "error" ? <XCircle aria-hidden="true" /> : null}
              {syncStatus === "idle" ? <CloudUpload aria-hidden="true" /> : null}
              {syncStatus === "syncing"
                ? "Syncing..."
                : syncStatus === "success"
                ? "Synced!"
                : syncStatus === "error"
                ? "Failed"
                : "Sync to Drive"}
            </Button>
            <Button onClick={() => navigate("/works/new")}>
              <Plus aria-hidden="true" />
              Create
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or tender ID"
            aria-label="Search works"
          />
        </InputGroup>

        <NativeSelect
          className="sm:w-48"
          aria-label="Filter by status"
          value={statusFilter ?? ""}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {(Object.keys(WORK_STATUS_LABELS) as WorkStatus[]).map((status) => (
            <NativeSelectOption key={status} value={status}>
              {WORK_STATUS_LABELS[status]}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}

        <p className="text-sm text-muted-foreground sm:ml-auto">
          {filteredWorks.length} of {works.length}
        </p>
      </div>

      <div>
        {error ? (
          <Card>
            <ErrorState message={error} onRetry={() => void loadWorks()} />
          </Card>
        ) : (
          <DataTable
            columns={columns}
            rows={pagedWorks}
            getRowKey={(item) => item.id}
            loading={loading}
            loadingLabel="Loading works..."
            tableMinWidth="920px"
            sort={{ key: sortKey, direction: sortDirection, onSort: handleSort }}
            renderMobileCard={renderMobileCard}
            emptyTitle={works.length === 0 ? "No work items yet" : "No matching work items"}
            emptyDescription={
              works.length === 0
                ? "Create a work order to track resources, bills and attachments."
                : "Try changing your search or status filter."
            }
            emptyAction={
              works.length === 0 ? (
                <Button size="sm" onClick={() => navigate("/works/new")}>
                  <Plus aria-hidden="true" />
                  Create work
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
            pagination={
              <Pagination
                page={pagination.page}
                pageCount={pagination.pageCount}
                pageSize={pagination.pageSize}
                totalItems={pagination.totalItems}
                startIndex={pagination.startIndex}
                endIndex={pagination.endIndex}
                itemLabel="works"
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
              />
            }
          />
        )}
      </div>

      <WorkPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={previewTitle}
        loading={previewLoading}
        data={previewData}
      />

      <ConfirmDialog
        open={deletingTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingTarget(null);
        }}
        title="Delete work?"
        description={
          deletingTarget
            ? `Delete "${deletingTarget.work_name}"? This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
