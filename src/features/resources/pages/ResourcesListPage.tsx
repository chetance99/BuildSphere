import { useCallback, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Button, Flex, IconButton, Input, Text } from "@chakra-ui/react";
import { Pencil, Plus, Search, Trash } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { useToast } from "../../../core/ui/toaster/useToast";
import { deleteResource } from "../api";
import { ResourceFormModal } from "../components/ResourceFormModal";
import { useResourcesList } from "../hooks";
import type { Resource } from "../types";

export default function ResourcesListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const { resources, loading, error, reload } = useResourcesList();

  const [search, setSearch] = useState("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);

  const modalId = searchParams.get("id");
  const isNew = !modalId && searchParams.get("new") === "1";
  const modalOpen = Boolean(modalId) || isNew;

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = resources.filter((item) => {
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.types ?? "").toLowerCase().includes(query) ||
        (item.units ?? "").toLowerCase().includes(query)
      );
    });
    return [...list].sort((a, b) => {
      const compare = a.name.localeCompare(b.name);
      return sortDirection === "asc" ? compare : -compare;
    });
  }, [resources, search, sortDirection]);

  const pagination = useUrlPagination({
    totalItems: filteredResources.length,
    resetKey: `${search.trim().toLowerCase()}|${sortDirection}`,
  });

  const pagedResources = filteredResources.slice(
    pagination.startIndex,
    pagination.endIndex
  );

  const closeModal = useCallback(() => {
    navigate("/resources", { replace: true });
  }, [navigate]);

  const handleSaved = useCallback(() => {
    closeModal();
    void reload();
  }, [closeModal, reload]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteResource(deleteTarget);
      toast({ title: "Resource deleted", status: "success" });
      await reload();
    } catch (err) {
      toast({
        title: "Could not delete resource",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const columns: DataTableColumn<Resource>[] = [
    {
      key: "name",
      header: "Resource Name",
      sortable: true,
      render: (item) => <strong>{item.name}</strong>,
    },
    {
      key: "types",
      header: "Types",
      render: (item) => item.types || "-",
    },
    {
      key: "units",
      header: "Units",
      render: (item) => item.units || "-",
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => (
        <Flex gap={0.5} whiteSpace="nowrap">
          <IconButton
            aria-label={`Edit ${item.name}`}
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/resources?id=${item.id}`)}
          >
            <Pencil size={16} />
          </IconButton>
          <IconButton
            aria-label={`Delete ${item.name}`}
            size="sm"
            variant="ghost"
            colorPalette="red"
            onClick={() => setDeleteTarget(item)}
          >
            <Trash size={16} />
          </IconButton>
        </Flex>
      ),
    },
  ];

  const renderMobileCard = (item: Resource) => (
    <Box>
      <Text
        fontWeight="700"
        fontSize="md"
        color="gray.800"
        mb={2}
        wordBreak="break-word"
        title={item.name}
      >
        {item.name}
      </Text>
      <Flex align="center" gap={3} flexWrap="wrap" mb={3}>
        <Text fontSize="xs" color="gray.500">
          Types:{" "}
          <Text as="span" fontWeight="600" color="blue.600">
            {item.types || "—"}
          </Text>
        </Text>
        <Text fontSize="xs" color="gray.500">
          Units:{" "}
          <Text as="span" fontWeight="600" color="purple.600">
            {item.units || "—"}
          </Text>
        </Text>
      </Flex>
      <Flex justify="flex-end" gap={1} borderTop="1px solid" borderColor="gray.100" pt={2}>
        <IconButton
          aria-label={`Edit ${item.name}`}
          size="sm"
          variant="ghost"
          onClick={() => navigate(`/resources?id=${item.id}`)}
        >
          <Pencil size={16} />
        </IconButton>
        <IconButton
          aria-label={`Delete ${item.name}`}
          size="sm"
          variant="ghost"
          colorPalette="red"
          onClick={() => setDeleteTarget(item)}
        >
          <Trash size={16} />
        </IconButton>
      </Flex>
    </Box>
  );

  return (
    <Box>
      <PageHeader
        title="Resources"
        description="Manage the resource master, per-site stock and transfers."
        actions={
          <Button size="sm" colorPalette="blue" onClick={() => navigate("/resources?new=1")}>
            <Plus size={16} />
            Create
          </Button>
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
                placeholder="Search by name, type or unit"
                aria-label="Search resources"
                border="none"
                outline="none"
                p={0}
                h="auto"
                bg="transparent"
                _focus={{ boxShadow: "none" }}
              />
            </Flex>
          </Box>

          {search.trim() ? (
            <Button size="xs" variant="ghost" onClick={() => setSearch("")}>
              Clear search
            </Button>
          ) : null}

          <Text fontSize="sm" color="gray.500" ml={{ base: 0, sm: "auto" }}>
            {filteredResources.length} of {resources.length}
          </Text>
        </Flex>
      </Box>

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : (
          <DataTable
            columns={columns}
            rows={pagedResources}
            getRowKey={(item) => item.id}
            loading={loading}
            loadingLabel="Loading resources..."
            tableMinWidth="560px"
            sort={{
              key: "name",
              direction: sortDirection,
              onSort: () =>
                setSortDirection((current) => (current === "asc" ? "desc" : "asc")),
            }}
            renderMobileCard={renderMobileCard}
            emptyTitle={resources.length === 0 ? "No resources yet" : "No matching resources"}
            emptyDescription={
              resources.length === 0
                ? "Create a resource to start tracking stock across sites."
                : "Try changing your search text."
            }
            emptyAction={
              resources.length === 0 ? (
                <Button size="sm" colorPalette="blue" onClick={() => navigate("/resources?new=1")}>
                  <Plus size={15} />
                  Create resource
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setSearch("")}>
                  Clear search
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
                  itemLabel="resources"
                  onPageChange={pagination.setPage}
                  onPageSizeChange={pagination.setPageSize}
                />
              </Box>
            }
          />
        )}
      </Box>

      {modalOpen ? (
        <ResourceFormModal
          key={isNew ? "new" : modalId ?? "none"}
          resourceId={modalId}
          isNew={isNew}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete resource?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        onConfirm={handleConfirmDelete}
      />
    </Box>
  );
}
