import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Button, Flex, IconButton, Table, Text } from "@chakra-ui/react";
import { Pencil, Plus, Trash } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { PageHeader } from "../../../core/ui/PageHeader";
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

  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);

  const modalId = searchParams.get("id");
  const isNew = !modalId && searchParams.get("new") === "1";
  const modalOpen = Boolean(modalId) || isNew;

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

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }}>
        {error ? (
          <ErrorState message={error} onRetry={() => void reload()} />
        ) : (
          <>
            <Box display={{ base: "block", md: "none" }}>
              {loading ? (
                <Text color="gray.400" textAlign="center" py={8}>
                  Loading...
                </Text>
              ) : resources.length === 0 ? (
                <EmptyState
                  title="No resources found"
                  description="Create a resource to start tracking stock across sites."
                />
              ) : (
                <Box display="flex" flexDirection="column" gap={3}>
                  {resources.map((item) => (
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
                      <Text
                        fontWeight="700"
                        fontSize="md"
                        color="gray.800"
                        mb={2}
                        overflow="hidden"
                        textOverflow="ellipsis"
                        whiteSpace="nowrap"
                        maxW="calc(100% - 80px)"
                        title={item.name}
                      >
                        {item.name}
                      </Text>
                      <Flex align="center" gap={3} flexWrap="wrap">
                        {item.types ? (
                          <Text fontSize="xs" color="gray.500">
                            Types:{" "}
                            <Text as="span" fontWeight="600" color="blue.600">
                              {item.types}
                            </Text>
                          </Text>
                        ) : null}
                        {item.units ? (
                          <Text fontSize="xs" color="gray.500">
                            Units:{" "}
                            <Text as="span" fontWeight="600" color="purple.600">
                              {item.units}
                            </Text>
                          </Text>
                        ) : null}
                      </Flex>
                      <Flex position="absolute" bottom={3} right={3} gap={0} align="center">
                        <IconButton
                          aria-label="Edit resource"
                          size="sm"
                          variant="ghost"
                          onClick={() => navigate(`/resources?id=${item.id}`)}
                        >
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          aria-label="Delete resource"
                          size="sm"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash size={16} />
                        </IconButton>
                      </Flex>
                      <Box h="32px" />
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            <Box display={{ base: "none", md: "block" }} overflowX="auto">
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Resource Name</Table.ColumnHeader>
                    <Table.ColumnHeader>Types</Table.ColumnHeader>
                    <Table.ColumnHeader>Units</Table.ColumnHeader>
                    <Table.ColumnHeader>Actions</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {loading ? (
                    <Table.Row>
                      <Table.Cell colSpan={4}>Loading...</Table.Cell>
                    </Table.Row>
                  ) : resources.length === 0 ? (
                    <Table.Row>
                      <Table.Cell colSpan={4} py={2}>
                        <EmptyState
                          title="No resources found"
                          description="Create a resource to start tracking stock across sites."
                        />
                      </Table.Cell>
                    </Table.Row>
                  ) : (
                    resources.map((item) => (
                      <Table.Row key={item.id}>
                        <Table.Cell>{item.name}</Table.Cell>
                        <Table.Cell>{item.types || "-"}</Table.Cell>
                        <Table.Cell>{item.units || "-"}</Table.Cell>
                        <Table.Cell>
                          <IconButton
                            aria-label="Edit resource"
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/resources?id=${item.id}`)}
                          >
                            <Pencil size={16} />
                          </IconButton>
                          <IconButton
                            aria-label="Delete resource"
                            size="sm"
                            variant="ghost"
                            colorPalette="red"
                            onClick={() => setDeleteTarget(item)}
                          >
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
