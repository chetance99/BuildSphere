import { useCallback, useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { SearchInput } from "../../../core/ui/SearchInput";
import { StatusBadge } from "../../../core/ui/StatusBadge";
import { Button } from "../../../core/ui/primitives/button";
import { Card } from "../../../core/ui/primitives/card";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { SiteFormModal } from "../components/SiteFormModal";
import { useSitesList } from "../hooks";
import type { Site } from "../types";

type StatusFilter = "all" | "active" | "inactive";

function SiteStatusBadge({ active }: { active: boolean }) {
  return (
    <StatusBadge
      bg={active ? "#dcfce7" : "#e2e8f0"}
      color={active ? "#166534" : "#475569"}
    >
      {active ? "Active" : "Inactive"}
    </StatusBadge>
  );
}

export default function SitesPage() {
  const { sites, loading, error, reload } = useSitesList();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [formOpen, setFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);

  const filteredSites = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = sites.filter((site) => {
      if (statusFilter === "active" && !site.is_active) return false;
      if (statusFilter === "inactive" && site.is_active) return false;
      if (!query) return true;
      return (
        site.name.toLowerCase().includes(query) ||
        (site.location ?? "").toLowerCase().includes(query)
      );
    });
    return [...list].sort((a, b) => {
      const compare = a.name.localeCompare(b.name);
      return sortDirection === "asc" ? compare : -compare;
    });
  }, [sites, search, statusFilter, sortDirection]);

  const pagination = useUrlPagination({
    totalItems: filteredSites.length,
    resetKey: `${search.trim().toLowerCase()}|${statusFilter}|${sortDirection}`,
  });

  const pagedSites = filteredSites.slice(pagination.startIndex, pagination.endIndex);

  const openCreate = () => {
    setEditingSite(null);
    setFormOpen(true);
  };

  const openEdit = (site: Site) => {
    setEditingSite(site);
    setFormOpen(true);
  };

  const handleSaved = useCallback(() => {
    setFormOpen(false);
    setEditingSite(null);
    void reload();
  }, [reload]);

  const handleClose = useCallback(() => {
    setFormOpen(false);
    setEditingSite(null);
  }, []);

  const columns: DataTableColumn<Site>[] = [
    {
      key: "name",
      header: "Site Name",
      sortable: true,
      render: (site) => <span className="font-medium">{site.name}</span>,
    },
    {
      key: "location",
      header: "Location",
      render: (site) => site.location || "-",
    },
    {
      key: "labourers",
      header: "Labourers",
      align: "right",
      render: (site) => site.labourer_count,
    },
    {
      key: "status",
      header: "Status",
      render: (site) => <SiteStatusBadge active={site.is_active} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (site) => renderEdit(site),
    },
  ];

  const renderEdit = (site: Site) => (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={`Edit ${site.name}`}
      title="Edit"
      onClick={() => openEdit(site)}
    >
      <Pencil aria-hidden="true" />
    </Button>
  );

  const renderMobileCard = (site: Site) => (
    <div>
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="font-semibold break-words">{site.name}</p>
        <SiteStatusBadge active={site.is_active} />
      </div>
      <div className="mb-2 flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{site.location || "No location"}</span>
        <span className="font-medium">
          {site.labourer_count} labourer{site.labourer_count === 1 ? "" : "s"}
        </span>
      </div>
      <div className="flex justify-end border-t pt-2">{renderEdit(site)}</div>
    </div>
  );

  const hasFilters = Boolean(search.trim() || statusFilter !== "all");
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
  };

  return (
    <div>
      <PageHeader
        title="Sites"
        description="Manage construction sites and their active status."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" />
            Add Site
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or location"
          aria-label="Search sites"
        />
        <NativeSelect
          className="sm:w-44"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
        >
          <NativeSelectOption value="all">All statuses</NativeSelectOption>
          <NativeSelectOption value="active">Active</NativeSelectOption>
          <NativeSelectOption value="inactive">Inactive</NativeSelectOption>
        </NativeSelect>
        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
        <p className="text-sm text-muted-foreground sm:ml-auto">
          {filteredSites.length} of {sites.length}
        </p>
      </div>

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void reload()} />
        </Card>
      ) : (
        <DataTable
          columns={columns}
          rows={pagedSites}
          getRowKey={(site) => site.id}
          loading={loading}
          loadingLabel="Loading sites..."
          tableMinWidth="560px"
          sort={{
            key: "name",
            direction: sortDirection,
            onSort: () => setSortDirection((current) => (current === "asc" ? "desc" : "asc")),
          }}
          renderMobileCard={renderMobileCard}
          emptyTitle={sites.length === 0 ? "No sites yet" : "No matching sites"}
          emptyDescription={
            sites.length === 0
              ? "Add a site to assign labourers and track per-site stock."
              : "Try changing your search or status filter."
          }
          emptyAction={
            sites.length === 0 ? (
              <Button size="sm" onClick={openCreate}>
                <Plus aria-hidden="true" />
                Add site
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
              itemLabel="sites"
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          }
        />
      )}

      {formOpen ? (
        <SiteFormModal
          key={editingSite?.id ?? "new"}
          site={editingSite}
          onClose={handleClose}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
