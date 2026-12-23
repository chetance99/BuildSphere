import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Button, Flex, IconButton, Spinner, Table, Text } from "@chakra-ui/react";
import {
  CheckCircle,
  CloudUpload,
  Download,
  Eye,
  Pencil,
  Plus,
  Trash,
  XCircle,
} from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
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
import { aggregateResources, buildAllWorksReportCsv, buildWorkReportCsv } from "../services/report";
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

function isWorkStatus(value: string | null): value is WorkStatus {
  return value !== null && value in WORK_STATUS_LABELS;
}

function StatusBadge({ status }: { status: WorkStatus }) {
  const colors = WORK_STATUS_COLORS[status];
  return (
    <Box
      as="span"
      display="inline-block"
      px={2}
      py={0.5}
      rounded="full"
      fontSize="xs"
      fontWeight="600"
      bg={colors.bg}
      color={colors.color}
      whiteSpace="nowrap"
    >
      {WORK_STATUS_LABELS[status]}
    </Box>
  );
}

function truncate(text: string, max = 24): string {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

export default function WorksListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<WorkItem | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<AggregatedResource[]>([]);
  const [previewTitle, setPreviewTitle] = useState("");

  const statusParam = searchParams.get("status");
  const statusFilter = isWorkStatus(statusParam) ? statusParam : null;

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

  const visibleWorks = statusFilter
    ? works.filter((work) => getWorkStatus(work) === statusFilter)
    : works;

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
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewTitle(work.work_name);
    setPreviewData([]);
    try {
      const rows = await getWorkResources(work.id);
      setPreviewData(aggregateResources(rows));
    } catch (err) {
      toast({
        title: "Could not load preview",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setPreviewLoading(false);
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

  return (
    <Box>
      <PageHeader
        title="Work List"
        description="Create work orders, track resources and bills, and export reports."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void handleDownloadAll()} loading={downloading} disabled={works.length === 0}>
              <Download size={16} />
              Download All
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleSyncToDrive()}
              disabled={syncStatus === "syncing" || works.length === 0}
              colorPalette={syncStatus === "success" ? "green" : syncStatus === "error" ? "red" : "blue"}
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

      {statusFilter ? (
        <Flex
          mb={4}
          px={3}
          py={2}
          rounded="md"
          bg="#eef2ff"
          border="1px solid"
          borderColor="#c7d2fe"
          align="center"
          justify="space-between"
          gap={2}
        >
          <Text fontSize="sm" color="#3730a3">
            Showing only <strong>{WORK_STATUS_LABELS[statusFilter]}</strong> works
          </Text>
          <Button size="xs" variant="ghost" onClick={() => navigate("/works")}>
            Clear filter
          </Button>
        </Flex>
      ) : null}

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void loadWorks()} />
        ) : (
          <>
            <Box display={{ base: "block", md: "none" }}>
              {loading ? (
                <Text color="gray.400" textAlign="center" py={8}>Loading...</Text>
              ) : visibleWorks.length === 0 ? (
                <EmptyState title="No work items found" description="Create a work order to get started." />
              ) : (
                <Box display="flex" flexDirection="column" gap={3}>
                  {visibleWorks.map((item) => {
                    const status = getWorkStatus(item);
                    return (
                      <Box
                        key={item.id}
                        bg="white"
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="12px"
                        p={4}
                        shadow="sm"
                        position="relative"
                      >
                        <Text fontWeight="700" fontSize="md" color="gray.800" mb={1} overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap" maxW="calc(100% - 48px)" title={item.work_name}>
                          {item.work_name}
                        </Text>
                        <Box mb={2}>
                          <StatusBadge status={status} />
                        </Box>
                        <Flex align="center" gap={3} flexWrap="wrap">
                          <Text fontSize="xs" color="gray.500">
                            ID: <Text as="span" fontWeight="600" color="blue.600">{item.tender_id ?? "—"}</Text>
                          </Text>
                          <Text fontSize="xs" color="gray.500">
                            Cost: <Text as="span" fontWeight="600" color="purple.600">{formatCurrency(item.cost)}</Text>
                          </Text>
                          {item.final_amount !== null ? (
                            <Text fontSize="xs" color="gray.500">
                              Final: <Text as="span" fontWeight="600" color="green.600">{formatCurrency(item.final_amount)}</Text>
                            </Text>
                          ) : null}
                        </Flex>
                        <Flex position="absolute" bottom={3} right={3} gap={0} align="center">
                          <IconButton aria-label="Preview" size="sm" variant="ghost" onClick={() => void handlePreview(item)}>
                            <Eye size={16} />
                          </IconButton>
                          <IconButton aria-label="Edit" size="sm" variant="ghost" onClick={() => navigate(`/works/${item.id}`)}>
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton aria-label="Download" size="sm" variant="ghost" onClick={() => void handleDownloadRow(item)}>
                            <Download size={16} />
                          </IconButton>
                          <IconButton aria-label="Delete" size="sm" variant="ghost" colorPalette="red" onClick={() => setDeletingTarget(item)}>
                            <Trash size={16} />
                          </IconButton>
                        </Flex>
                        <Box h="32px" />
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>

            <Box display={{ base: "none", md: "block" }} overflowX="auto">
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Work Name</Table.ColumnHeader>
                    <Table.ColumnHeader>Tender ID</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">Cost</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">Excess/Less</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">Final Amount</Table.ColumnHeader>
                    <Table.ColumnHeader>Validity</Table.ColumnHeader>
                    <Table.ColumnHeader>Status</Table.ColumnHeader>
                    <Table.ColumnHeader>Actions</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {loading ? (
                    <Table.Row>
                      <Table.Cell colSpan={8}>Loading...</Table.Cell>
                    </Table.Row>
                  ) : visibleWorks.length === 0 ? (
                    <Table.Row>
                      <Table.Cell colSpan={8} py={2}>
                        <EmptyState
                          title="No work items found"
                          description={statusFilter ? "Try clearing the status filter." : "Create a work order to get started."}
                        />
                      </Table.Cell>
                    </Table.Row>
                  ) : (
                    visibleWorks.map((item) => (
                      <Table.Row key={item.id}>
                        <Table.Cell title={item.work_name}>{truncate(item.work_name)}</Table.Cell>
                        <Table.Cell>{item.tender_id ?? "-"}</Table.Cell>
                        <Table.Cell textAlign="end">{formatCurrency(item.cost)}</Table.Cell>
                        <Table.Cell textAlign="end">
                          {item.applied_difference !== null ? `${item.applied_difference}%` : "-"}
                        </Table.Cell>
                        <Table.Cell textAlign="end">{formatCurrency(item.final_amount)}</Table.Cell>
                        <Table.Cell>{item.validity ?? "-"}</Table.Cell>
                        <Table.Cell>
                          <StatusBadge status={getWorkStatus(item)} />
                        </Table.Cell>
                        <Table.Cell whiteSpace="nowrap">
                          <IconButton aria-label="Preview" size="sm" variant="ghost" onClick={() => void handlePreview(item)}>
                            <Eye size={16} />
                          </IconButton>
                          <IconButton aria-label="Edit" size="sm" variant="ghost" onClick={() => navigate(`/works/${item.id}`)}>
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton aria-label="Download" size="sm" variant="ghost" onClick={() => void handleDownloadRow(item)}>
                            <Download size={16} />
                          </IconButton>
                          <IconButton aria-label="Delete" size="sm" variant="ghost" colorPalette="red" onClick={() => setDeletingTarget(item)}>
                            <Trash size={16} />
                          </IconButton>
                        </Table.Cell>
                      </Table.Row>
                    ))
                  )}
                </Table.Body>
              </Table.Root>
            </Box>
          </>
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
