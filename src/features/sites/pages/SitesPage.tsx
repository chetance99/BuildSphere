import { useCallback, useMemo, useState } from "react";
import { Box, Button, Flex, IconButton, Input, NativeSelect, Text } from "@chakra-ui/react";
import { Pencil, Plus, Search } from "lucide-react";
import { useUrlPagination } from "../../../core/hooks/pagination";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Pagination } from "../../../core/ui/Pagination";
import { StatusBadge } from "../../../core/ui/StatusBadge";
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
      render: (site) => <strong>{site.name}</strong>,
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
      render: (site) => (
        <IconButton
          aria-label={`Edit ${site.name}`}
          size="sm"
          variant="ghost"
          onClick={() => openEdit(site)}
        >
          <Pencil size={16} />
        </IconButton>
      ),
    },
  ];

  const renderMobileCard = (site: Site) => (
    <Box>
      <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
        <Text fontWeight="700" fontSize="md" color="gray.800" wordBreak="break-word">
          {site.name}
        </Text>
        <SiteStatusBadge active={site.is_active} />
      </Flex>
      <Flex justify="space-between" align="center" gap={2} mb={2}>
        <Text fontSize="xs" color="gray.500">
          {site.location || "No location"}
        </Text>
        <Text fontSize="xs" color="gray.600" fontWeight="600">
          {site.labourer_count} labourer{site.labourer_count === 1 ? "" : "s"}
        </Text>
      </Flex>
      <Flex justify="flex-end" borderTop="1px solid" borderColor="gray.100" pt={2}>
        <IconButton
          aria-label={`Edit ${site.name}`}
          size="sm"
          variant="ghost"
          onClick={() => openEdit(site)}
        >
          <Pencil size={16} />
        </IconButton>
      </Flex>
    </Box>
  );

  const hasFilters = Boolean(search.trim() || statusFilter !== "all");

  return (
    <Box>
      <PageHeader
        title="Sites"
        description="Manage construction sites and their active status."
        actions={
          <Button size="sm" colorPalette="blue" onClick={openCreate}>
            <Plus size={16} />
            Add Site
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
                placeholder="Search by name or location"
                aria-label="Search sites"
                border="none"
                outline="none"
                p={0}
                h="auto"
                bg="transparent"
                _focus={{ boxShadow: "none" }}
              />
            </Flex>
          </Box>

          <Box minW="150px" flex={{ base: "1 1 100%", sm: "0 1 180px" }}>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                aria-label="Filter by status"
                value={statusFilter}
                h="36px"
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect.Field>
            </NativeSelect.Root>
          </Box>

          {hasFilters ? (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          ) : null}

          <Text fontSize="sm" color="gray.500" ml={{ base: 0, sm: "auto" }}>
            {filteredSites.length} of {sites.length}
          </Text>
        </Flex>
      </Box>

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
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
              onSort: () =>
                setSortDirection((current) => (current === "asc" ? "desc" : "asc")),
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
                <Button size="sm" colorPalette="blue" onClick={openCreate}>
                  <Plus size={15} />
                  Add site
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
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
                  itemLabel="sites"
                  onPageChange={pagination.setPage}
                  onPageSizeChange={pagination.setPageSize}
                />
              </Box>
            }
          />
        )}
      </Box>

      {formOpen ? (
        <SiteFormModal
          key={editingSite?.id ?? "new"}
          site={editingSite}
          onClose={handleClose}
          onSaved={handleSaved}
        />
      ) : null}
    </Box>
  );
}
