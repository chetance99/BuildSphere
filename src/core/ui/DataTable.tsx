import type { ReactNode } from "react";
import { Box, Table } from "@chakra-ui/react";
import { EmptyState } from "./EmptyState";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  width?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  loading?: boolean;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  loadingLabel = "Loading...",
  emptyTitle = "Nothing to show",
  emptyDescription,
  emptyAction,
}: DataTableProps<T>) {
  return (
    <Box overflowX="auto" w="100%">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            {columns.map((column) => (
              <Table.ColumnHeader
                key={column.key}
                textAlign={column.align ?? "left"}
                width={column.width}
                whiteSpace="nowrap"
              >
                {column.header}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {loading ? (
            <Table.Row>
              <Table.Cell colSpan={columns.length} textAlign="center" color="gray.500" py={6}>
                {loadingLabel}
              </Table.Cell>
            </Table.Row>
          ) : rows.length === 0 ? (
            <Table.Row>
              <Table.Cell colSpan={columns.length} py={2}>
                <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} compact />
              </Table.Cell>
            </Table.Row>
          ) : (
            rows.map((row, index) => (
              <Table.Row key={getRowKey(row, index)}>
                {columns.map((column) => (
                  <Table.Cell key={column.key} textAlign={column.align ?? "left"} verticalAlign="middle">
                    {column.render(row)}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))
          )}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}
