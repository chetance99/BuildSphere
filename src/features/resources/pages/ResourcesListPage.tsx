import { useCallback, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Pencil, Plus, Trash } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { SearchInput } from "../../../core/ui/SearchInput";
import { Button } from "../../../core/ui/primitives/button";
import { Card } from "../../../core/ui/primitives/card";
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
      render: (item) => <span className="font-medium">{item.name}</span>,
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
      render: (item) => <div className="flex whitespace-nowrap">{renderActions(item)}</div>,
    },
  ];

  const renderActions = (item: Resource) => (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Edit ${item.name}`}
        title="Edit"
        onClick={() => navigate(`/resources?id=${item.id}`)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        aria-label={`Delete ${item.name}`}
        title="Delete"
        onClick={() => setDeleteTarget(item)}
      >
        <Trash aria-hidden="true" />
      </Button>
    </>
  );

  const renderMobileCard = (item: Resource) => (
    <div>
      <p className="mb-2 font-semibold break-words">{item.name}</p>
      <dl className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <div className="flex gap-1">
          <dt className="text-muted-foreground">Types:</dt>
          <dd className="font-medium">{item.types || "—"}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-muted-foreground">Units:</dt>
          <dd className="font-medium">{item.units || "—"}</dd>
        </div>
      </dl>
      <div className="flex justify-end gap-1 border-t pt-2">{renderActions(item)}</div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Resources"
        description="Manage the resource master, per-site stock and transfers."
        actions={
          <Button onClick={() => navigate("/resources?new=1")}>
            <Plus aria-hidden="true" />
            Create
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name, type or unit"
          aria-label="Search resources"
        />
        {search.trim() ? (
          <Button size="sm" variant="ghost" onClick={() => setSearch("")}>
            Clear search
          </Button>
        ) : null}
        <p className="text-sm text-muted-foreground sm:ml-auto">
          {filteredResources.length} of {resources.length}
        </p>
      </div>

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void reload()} />
        </Card>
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
            onSort: () => setSortDirection((current) => (current === "asc" ? "desc" : "asc")),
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
              <Button size="sm" onClick={() => navigate("/resources?new=1")}>
                <Plus aria-hidden="true" />
                Create resource
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setSearch("")}>
                Clear search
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
              itemLabel="resources"
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          }
        />
      )}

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
    </div>
  );
}
