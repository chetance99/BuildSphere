import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Box,
  Button,
  Flex,
  IconButton,
  Input,
  NativeSelect,
  Spinner,
  Text,
} from "@chakra-ui/react";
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
        <Text fontWeight="600" color="gray.800" title={item.work_name}>
          {truncate(item.work_name)}
        </Text>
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
      render: (item) => (
        <Flex gap={0.5} whiteSpace="nowrap">
          <IconButton
            aria-label={`Preview ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => void handlePreview(item)}
          >
            <Eye size={16} />
          </IconButton>
          <IconButton
            aria-label={`Edit ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/works/${item.id}`)}
          >
            <Pencil size={16} />
          </IconButton>
          <IconButton
            aria-label={`Download ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => void handleDownloadRow(item)}
          >
            <Download size={16} />
          </IconButton>
          <IconButton
            aria-label={`Delete ${item.work_name}`}
            size="sm"
            variant="ghost"
            colorPalette="red"
            onClick={() => setDeletingTarget(item)}
          >
            <Trash size={16} />
          </IconButton>
        </Flex>
      ),
    },
  ];

  const renderMobileCard = (item: WorkItem) => {
    const status = getWorkStatus(item);
    return (
      <Box>
        <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
          <Text
            fontWeight="700"
            fontSize="md"
            color="gray.800"
            wordBreak="break-word"
            title={item.work_name}
          >
            {item.work_name}
          </Text>
          <WorkStatusPill status={status} />
        </Flex>
        <Flex align="center" gap={3} flexWrap="wrap" mb={3}>
          <Text fontSize="xs" color="gray.500">
            ID:{" "}
            <Text as="span" fontWeight="600" color="blue.600">
              {item.tender_id ?? "—"}
            </Text>
          </Text>
          <Text fontSize="xs" color="gray.500">
            Cost:{" "}
            <Text as="span" fontWeight="600" color="purple.600">
              {formatCurrency(item.cost)}
            </Text>
          </Text>
          {item.final_amount !== null ? (
            <Text fontSize="xs" color="gray.500">
              Final:{" "}
              <Text as="span" fontWeight="600" color="green.600">
                {formatCurrency(item.final_amount)}
              </Text>
            </Text>
          ) : null}
        </Flex>
        <Flex justify="flex-end" gap={1} borderTop="1px solid" borderColor="gray.100" pt={2}>
          <IconButton
            aria-label={`Preview ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => void handlePreview(item)}
          >
            <Eye size={16} />
          </IconButton>
          <IconButton
            aria-label={`Edit ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/works/${item.id}`)}
          >
            <Pencil size={16} />
          </IconButton>
          <IconButton
            aria-label={`Download ${item.work_name}`}
            size="sm"
            variant="ghost"
            onClick={() => void handleDownloadRow(item)}
          >
            <Download size={16} />
          </IconButton>
          <IconButton
            aria-label={`Delete ${item.work_name}`}
            size="sm"
            variant="ghost"
            colorPalette="red"
            onClick={() => setDeletingTarget(item)}
          >
            <Trash size={16} />
          </IconButton>
        </Flex>
      </Box>
    );
  };

  return (
    <Box>
      <PageHeader
        title="Work List"
        description="Create work orders, track resources and bills, and export reports."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleDownloadAll()}
              loading={downloading}
              disabled={works.length === 0}
            >
              <Download size={16} />
              Download All
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleSyncToDrive()}
              disabled={syncStatus === "syncing" || works.length === 0}
              colorPalette={
                syncStatus === "success"
                  ? "green"
                  : syncStatus === "error"
                  ? "red"
                  : "blue"
              }
            >
              {syncStatus === "syncing" ? <Spinner size="xs" /> : null}
              {syncStatus === "success" ? <CheckCircle size={15} /> : null}
              {syncStatus === "error" ? <XCircle size={15} /> : null}
              {syncStatus === "idle" ? <CloudUpload size={15} /> : null}
              {syncStatus === "syncing"
                ? "Syncing..."
                : syncStatus === "success"
                ? "Synced!"
                : syncStatus === "error"
                ? "Failed"
                : "Sync to Drive"}
            </Button>
            <Button size="sm" colorPalette="blue" onClick={() => navigate("/works/new")}>
              <Plus size={16} />
              Create
            </Button>
          </>
        }
      />

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }} mb={4}>
        <Flex gap={3} wrap="wrap" align="center">
          <Box flex={{ base: "1 1 100%", sm: "1 1 240px" }} maxW={{ base: "none", sm: "320px" }}>
            <Flex
              align="center"
              gap={2}
              border="1px solid"
              borderColor="gray.300"
              rounded="md"
              px={3}
              h="36px"
              bg="white"
            >
              <Search size={15} color="#718096" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or tender ID"
                aria-label="Search works"
                border="none"
                outline="none"
                p={0}
                h="auto"
                bg="transparent"
                _focus={{ boxShadow: "none" }}
              />
            </Flex>
          </Box>

          <Box minW="160px" flex={{ base: "1 1 100%", sm: "0 1 190px" }}>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                aria-label="Filter by status"
                value={statusFilter ?? ""}
                h="36px"
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="">All statuses</option>
                {(Object.keys(WORK_STATUS_LABELS) as WorkStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {WORK_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect.Field>
            </NativeSelect.Root>
          </Box>

          {hasFilters ? (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setSearch("");
                setStatusFilter("");
              }}
            >
              Clear filters
            </Button>
          ) : null}

          <Text fontSize="sm" color="gray.500" ml={{ base: 0, sm: "auto" }}>
            {filteredWorks.length} of {works.length}
          </Text>
        </Flex>
      </Box>

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void loadWorks()} />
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
                <Button size="sm" colorPalette="blue" onClick={() => navigate("/works/new")}>
                  <Plus size={15} />
                  Create work
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("");
                  }}
                >
                  Clear filters
                </Button>
              )
            }
            pagination={
              <Box w="100%">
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
              </Box>
            }
          />
        )}
      </Box>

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
    </Box>
  );
}
