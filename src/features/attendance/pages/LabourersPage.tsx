import { useCallback, useMemo, useState } from "react";
import {
  Box,
  Button,
  Flex,
  IconButton,
  Input,
  NativeSelect,
  Text,
} from "@chakra-ui/react";
import { Pencil, Plus, Search } from "lucide-react";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { StatusBadge } from "../../../core/ui/StatusBadge";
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
      render: (labourer) => <strong>{labourer.name}</strong>,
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
      render: (labourer) => (
        <IconButton
          aria-label={`Edit ${labourer.name}`}
          size="sm"
          variant="ghost"
          onClick={() => openEdit(labourer)}
        >
          <Pencil size={16} />
        </IconButton>
      ),
    },
  ];

  const renderMobileCard = (labourer: Labourer) => (
    <Box>
      <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
        <Box minW={0}>
          <Text fontWeight="700" fontSize="md" color="gray.800" wordBreak="break-word">
            {labourer.name}
          </Text>
          <Text fontSize="xs" color="gray.500">
            {labourer.trade || "No trade"} · {labourer.site_name || "Unassigned"}
          </Text>
        </Box>
        <LabourerStatusBadge active={labourer.is_active} />
      </Flex>
      <Flex justify="space-between" align="center" gap={2} mb={2}>
        <Text fontSize="xs" color="gray.600">
          {labourer.phone || "No phone"}
        </Text>
        <Text fontSize="sm" fontWeight="600" color="gray.800">
          ₹{formatIndianNumber(labourer.daily_wage, "0")}/day
        </Text>
      </Flex>
      <Flex justify="flex-end" borderTop="1px solid" borderColor="gray.100" pt={2}>
        <IconButton
          aria-label={`Edit ${labourer.name}`}
          size="sm"
          variant="ghost"
          onClick={() => openEdit(labourer)}
        >
          <Pencil size={16} />
        </IconButton>
      </Flex>
    </Box>
  );

  const error = labourersState.error ?? sitesState.error;
  const loading = labourersState.loading || sitesState.loading;
  const hasFilters = Boolean(search.trim() || siteFilter !== "all");

  const retry = () => {
    void labourersState.reload();
    void sitesState.reload();
  };

  return (
    <Box>
      <PageHeader
        title="Labourers"
        description="Manage the labour master, their trades, wages and home sites."
        actions={
          <Button size="sm" colorPalette="blue" onClick={openCreate}>
            <Plus size={16} />
            Add Labourer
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
                placeholder="Search by name, trade or phone"
                aria-label="Search labourers"
                border="none"
                outline="none"
                p={0}
                h="auto"
                bg="transparent"
                _focus={{ boxShadow: "none" }}
              />
            </Flex>
          </Box>

          <Box minW="180px" flex={{ base: "1 1 100%", sm: "0 1 220px" }}>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                aria-label="Filter by site"
                value={siteFilter}
                onChange={(event) => setSiteFilter(event.target.value)}
                h="36px"
              >
                <option value="all">All sites</option>
                <option value="unassigned">Unassigned</option>
                {sitesState.sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                    {!site.is_active ? " (inactive)" : ""}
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
                setSiteFilter("all");
              }}
            >
              Clear filters
            </Button>
          ) : null}

          <Text fontSize="sm" color="gray.500" ml={{ base: 0, sm: "auto" }}>
            {filtered.length} of {labourersState.labourers.length}
          </Text>
        </Flex>
      </Box>

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={retry} />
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
              labourersState.labourers.length === 0
                ? "No labourers yet"
                : "No matching labourers"
            }
            emptyDescription={
              labourersState.labourers.length === 0
                ? "Add a labourer to start marking attendance."
                : "Try changing the search text or site filter."
            }
            emptyAction={
              labourersState.labourers.length === 0 ? (
                <Button size="sm" colorPalette="blue" onClick={openCreate}>
                  <Plus size={15} />
                  Add labourer
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setSiteFilter("all");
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
                  itemLabel="labourers"
                  onPageChange={pagination.setPage}
                  onPageSizeChange={pagination.setPageSize}
                />
              </Box>
            }
          />
        )}
      </Box>

      {formOpen ? (
        <LabourerFormModal
          key={editingLabourer?.id ?? "new"}
          labourer={editingLabourer}
          sites={sitesState.sites}
          onClose={handleClose}
          onSaved={handleSaved}
        />
      ) : null}
    </Box>
  );
}
