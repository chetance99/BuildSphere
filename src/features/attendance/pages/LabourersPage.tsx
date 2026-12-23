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
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { formatIndianNumber } from "../../../core/utils/format";
import { LabourerFormModal } from "../components/LabourerFormModal";
import { useAttendanceSites, useLabourers } from "../hooks";
import type { Labourer } from "../types";

function StatusBadge({ active }: { active: boolean }) {
  return (
    <Box
      as="span"
      display="inline-block"
      px={2}
      py={0.5}
      rounded="full"
      fontSize="xs"
      fontWeight="600"
      bg={active ? "#dcfce7" : "#e2e8f0"}
      color={active ? "#166534" : "#475569"}
    >
      {active ? "Active" : "Inactive"}
    </Box>
  );
}

export default function LabourersPage() {
  const labourersState = useLabourers();
  const sitesState = useAttendanceSites();

  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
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
    return labourersState.labourers.filter((labourer) => {
      if (siteFilter === "unassigned") {
        if (labourer.site_id !== null) return false;
      } else if (siteFilter !== "all" && labourer.site_id !== siteFilter) {
        return false;
      }
      if (query && !labourer.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [labourersState.labourers, search, siteFilter]);

  const columns: DataTableColumn<Labourer>[] = [
    {
      key: "name",
      header: "Name",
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
      key: "wage",
      header: "Daily Wage",
      align: "right",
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
      render: (labourer) => <StatusBadge active={labourer.is_active} />,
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

  const error = labourersState.error ?? sitesState.error;
  const loading = labourersState.loading || sitesState.loading;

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
                placeholder="Search by name"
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

          <Text fontSize="sm" color="gray.500" ml={{ base: 0, sm: "auto" }}>
            Showing {filtered.length} of {labourersState.labourers.length}
          </Text>
        </Flex>
      </Box>

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            getRowKey={(labourer) => labourer.id}
            loading={loading}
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
