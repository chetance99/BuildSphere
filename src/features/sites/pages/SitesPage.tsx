import { useCallback, useState } from "react";
import { Box, Button, IconButton } from "@chakra-ui/react";
import { Pencil, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "../../../core/ui/DataTable";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
import { SiteFormModal } from "../components/SiteFormModal";
import { useSitesList } from "../hooks";
import type { Site } from "../types";

function SiteStatusBadge({ active }: { active: boolean }) {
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

export default function SitesPage() {
  const { sites, loading, error, reload } = useSitesList();
  const [formOpen, setFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);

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

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : (
          <DataTable
            columns={columns}
            rows={sites}
            getRowKey={(site) => site.id}
            loading={loading}
            emptyTitle="No sites yet"
            emptyDescription="Add a site to assign labourers and track per-site stock."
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
