import { Box, Spinner, Table, Text } from "@chakra-ui/react";
import { usePagination } from "../../../core/hooks/pagination";
import { EmptyState } from "../../../core/ui/EmptyState";
import { Modal } from "../../../core/ui/Modal";
import { Pagination } from "../../../core/ui/Pagination";
import { formatIndianNumber } from "../../../core/utils/format";
import type { AggregatedResource } from "../types";

interface WorkPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  loading: boolean;
  data: AggregatedResource[];
}

export function WorkPreviewDialog({
  open,
  onOpenChange,
  title,
  loading,
  data,
}: WorkPreviewDialogProps) {
  const pagination = usePagination({
    totalItems: data.length,
    initialPageSize: 10,
    resetKey: title,
  });
  const pagedData = data.slice(pagination.startIndex, pagination.endIndex);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Resources Preview" size="xl">
      <Text fontWeight="600" mb={3} color="gray.800">
        {title}
      </Text>
      {loading ? (
        <Box py={6} display="flex" justifyContent="center">
          <Spinner />
        </Box>
      ) : data.length === 0 ? (
        <EmptyState compact title="No resources found" />
      ) : (
        <Box>
          <Box overflowX="auto" border="1px solid" borderColor="gray.200" rounded="md">
            <Table.Root size="sm" bg="white" minW="460px">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Resource</Table.ColumnHeader>
                  <Table.ColumnHeader>Type</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Total Quantity</Table.ColumnHeader>
                  <Table.ColumnHeader>Unit</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {pagedData.map((resource, index) => (
                  <Table.Row
                    key={`${resource.resource_name}-${resource.resource_type}-${resource.resource_unit}-${index}`}
                  >
                    <Table.Cell>{resource.resource_name}</Table.Cell>
                    <Table.Cell>{resource.resource_type}</Table.Cell>
                    <Table.Cell textAlign="end">
                      {formatIndianNumber(resource.quantity, "0")}
                    </Table.Cell>
                    <Table.Cell>{resource.resource_unit}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
          <Box mt={3}>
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
        </Box>
      )}
    </Modal>
  );
}
