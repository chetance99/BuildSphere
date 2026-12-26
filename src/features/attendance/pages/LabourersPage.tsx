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
import { formatIndianNumber } from "../../../core/utils/format";
import { LabourerFormModal } from "../components/LabourerFormModal";
import { useAttendanceSites, useLabourers } from "../hooks";
import type { Labourer } from "../types";

type LabourerSortKey = "name" | "daily_wage";

function LabourerStatusBadge({ active }: { active: boolean }) {
  return (
    <StatusBadge
      bg={active ? "#dcfce7" : "#e2e8f0"}
      color={active ? "#166534" : "#475569"}
    >
      {active ? "Active" : "Inactive"}
    </StatusBadge>
  );
}

export default function LabourersPage() {
  const labourersState = useLabourers();
  const sitesState = useAttendanceSites();

  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
  const [sortKey, setSortKey] = useState<LabourerSortKey>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [formOpen, setFormOpen] = useState(false);
  const [editingLabourer, setEditingLabourer] = useState<Labourer | null>(null);

  const openCreate = () => {
    setEditingLabourer(null);
    setFormOpen(true);
  };

  const openEdit = (labourer: Labourer) => {
    setEditingLabourer(labourer);
    setFormOpen(true);
  };

  const handleClose = useCallback(() => {
    setFormOpen(false);
    setEditingLabourer(null);
  }, []);

  const { reload: reloadLabourers } = labourersState;

  const handleSaved = useCallback(() => {
    setFormOpen(false);
    setEditingLabourer(null);
    void reloadLabourers();
  }, [reloadLabourers]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = labourersState.labourers.filter((labourer) => {
      if (siteFilter === "unassigned") {
        if (labourer.site_id !== null) return false;
      } else if (siteFilter !== "all" && labourer.site_id !== siteFilter) {
        return false;
      }
      if (
        query &&
        !labourer.name.toLowerCase().includes(query) &&
        !(labourer.trade ?? "").toLowerCase().includes(query) &&
        !(labourer.phone ?? "").includes(query)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const compare =
        sortKey === "daily_wage"
          ? a.daily_wage - b.daily_wage
          : a.name.localeCompare(b.name);
      return sortDirection === "asc" ? compare : -compare;
    });
  }, [labourersState.labourers, search, siteFilter, sortKey, sortDirection]);

  const pagination = useUrlPagination({
    totalItems: filtered.length,
    resetKey: `${search.trim().toLowerCase()}|${siteFilter}|${sortKey}|${sortDirection}`,
  });

  const pagedLabourers = filtered.slice(pagination.startIndex, pagination.endIndex);

  const handleSort = useCallback(
    (key: string) => {
      const nextKey = key as LabourerSortKey;
      if (nextKey === sortKey) {
        setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(nextKey);
        setSortDirection(nextKey === "name" ? "asc" : "desc");
      }
    },
    [sortKey]
  );

  const columns: DataTableColumn<Labourer>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (labourer) => <span className="font-medium">{labourer.name}</span>,
    },
    {
      key: "phone",
      header: "Phone",
      render: (labourer) => labourer.phone || "-",
    },
    {
      key: "trade",
      header: "Trade",
      render: (labourer) => labourer.trade || "-",
    },
    {
      key: "daily_wage",
      header: "Daily Wage",
      align: "right",
      sortable: true,
      render: (labourer) => `₹${formatIndianNumber(labourer.daily_wage, "0")}`,
    },
    {
      key: "site",
      header: "Site",
      render: (labourer) => labourer.site_name || "Unassigned",
    },
    {
      key: "status",
      header: "Status",
      render: (labourer) => <LabourerStatusBadge active={labourer.is_active} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (labourer) => renderEdit(labourer),
    },
  ];

  const renderEdit = (labourer: Labourer) => (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={`Edit ${labourer.name}`}
      title="Edit"
      onClick={() => openEdit(labourer)}
    >
      <Pencil aria-hidden="true" />
    </Button>
  );

  const renderMobileCard = (labourer: Labourer) => (
    <div>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold break-words">{labourer.name}</p>
          <p className="text-xs text-muted-foreground">
            {labourer.trade || "No trade"} · {labourer.site_name || "Unassigned"}
          </p>
        </div>
        <LabourerStatusBadge active={labourer.is_active} />
      </div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{labourer.phone || "No phone"}</span>
        <span className="font-medium">₹{formatIndianNumber(labourer.daily_wage, "0")}/day</span>
      </div>
      <div className="flex justify-end border-t pt-2">{renderEdit(labourer)}</div>
    </div>
  );

  const error = labourersState.error ?? sitesState.error;
  const loading = labourersState.loading || sitesState.loading;
  const hasFilters = Boolean(search.trim() || siteFilter !== "all");

  const clearFilters = () => {
    setSearch("");
    setSiteFilter("all");
  };

  const retry = () => {
    void labourersState.reload();
    void sitesState.reload();
  };

  return (
    <div>
      <PageHeader
        title="Labourers"
        description="Manage the labour master, their trades, wages and home sites."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" />
            Add Labourer
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name, trade or phone"
          aria-label="Search labourers"
        />
        <NativeSelect
          className="sm:w-56"
          aria-label="Filter by site"
          value={siteFilter}
          onChange={(event) => setSiteFilter(event.target.value)}
        >
          <NativeSelectOption value="all">All sites</NativeSelectOption>
          <NativeSelectOption value="unassigned">Unassigned</NativeSelectOption>
          {sitesState.sites.map((site) => (
            <NativeSelectOption key={site.id} value={site.id}>
              {site.name}
              {!site.is_active ? " (inactive)" : ""}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
        <p className="text-sm text-muted-foreground sm:ml-auto">
          {filtered.length} of {labourersState.labourers.length}
        </p>
      </div>

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={retry} />
        </Card>
      ) : (
        <DataTable
          columns={columns}
          rows={pagedLabourers}
          getRowKey={(labourer) => labourer.id}
          loading={loading}
          loadingLabel="Loading labourers..."
          tableMinWidth="680px"
          sort={{ key: sortKey, direction: sortDirection, onSort: handleSort }}
          renderMobileCard={renderMobileCard}
          emptyTitle={
            labourersState.labourers.length === 0 ? "No labourers yet" : "No matching labourers"
          }
          emptyDescription={
            labourersState.labourers.length === 0
              ? "Add a labourer to start marking attendance."
              : "Try changing the search text or site filter."
          }
          emptyAction={
            labourersState.labourers.length === 0 ? (
              <Button size="sm" onClick={openCreate}>
                <Plus aria-hidden="true" />
                Add labourer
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
              itemLabel="labourers"
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          }
        />
      )}

      {formOpen ? (
        <LabourerFormModal
          key={editingLabourer?.id ?? "new"}
          labourer={editingLabourer}
          sites={sitesState.sites}
          onClose={handleClose}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
