import type { ReactNode } from "react";
import { Box, Button, Skeleton, Table } from "@chakra-ui/react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyState } from "./EmptyState";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  width?: string;
  sortable?: boolean;
}

export interface DataTableSort {
  key: string;
  direction: "asc" | "desc";
  onSort: (key: string) => void;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  loading?: boolean;
  loadingLabel?: string;
  loadingRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  sort?: DataTableSort;
  pagination?: ReactNode;
  tableMinWidth?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  loadingLabel = "Loading...",
  loadingRows = 5,
  emptyTitle = "Nothing to show",
  emptyDescription,
  emptyAction,
  renderMobileCard,
  sort,
  pagination,
  tableMinWidth = "640px",
}: DataTableProps<T>) {
  const renderHeaderCell = (column: DataTableColumn<T>) => {
    const active = sort?.key === column.key;
    const ariaSort = column.sortable
      ? active
        ? sort?.direction === "asc"
          ? "ascending"
          : "descending"
        : "none"
      : undefined;

    return (
      <Table.ColumnHeader
        key={column.key}
        textAlign={column.align ?? "left"}
        width={column.width}
        whiteSpace="nowrap"
        aria-sort={ariaSort}
      >
        {column.sortable && sort ? (
          <Button
            variant="ghost"
            size="xs"
            px={1}
            h="auto"
            fontWeight="600"
            color={active ? "purple.700" : "gray.700"}
            justifyContent={column.align === "right" ? "flex-end" : "flex-start"}
            w="100%"
            onClick={() => sort.onSort(column.key)}
          >
            {column.header}
            {active ? (
              sort.direction === "asc" ? (
                <ArrowUp size={12} />
              ) : (
                <ArrowDown size={12} />
              )
            ) : (
              <ArrowUpDown size={12} opacity={0.45} />
            )}
          </Button>
        ) : (
          column.header
        )}
      </Table.ColumnHeader>
    );
  };

  if (!loading && rows.length === 0) {
    return (
      <Box w="100%">
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
        {pagination ? <Box w="100%" mt={3}>{pagination}</Box> : null}
      </Box>
    );
  }

  return (
    <Box w="100%">
      {loading ? (
        renderMobileCard ? (
          <Box display={{ base: "flex", md: "none" }} flexDirection="column" gap={3}>
            {Array.from({ length: Math.min(loadingRows, 3) }, (_, index) => (
              <Box
                key={index}
                border="1px solid"
                borderColor="gray.200"
                rounded="md"
                p={4}
              >
                <Skeleton height="16px" width="60%" mb={3} />
                <Skeleton height="12px" width="40%" mb={2} />
                <Skeleton height="12px" width="75%" />
              </Box>
            ))}
          </Box>
        ) : null
      ) : renderMobileCard ? (
        <Box display={{ base: "flex", md: "none" }} flexDirection="column" gap={3}>
          {rows.map((row, index) => (
            <Box
              key={getRowKey(row, index)}
              border="1px solid"
              borderColor="gray.200"
              rounded="md"
              p={4}
              bg="white"
            >
              {renderMobileCard(row)}
            </Box>
          ))}
        </Box>
      ) : null}

      <Box
        display={renderMobileCard ? { base: "none", md: "block" } : "block"}
        overflowX="auto"
        w="100%"
        border="1px solid"
        borderColor="gray.200"
        rounded="md"
        aria-busy={loading || undefined}
      >
        {loading ? (
          <Box srOnly role="status">
            {loadingLabel}
          </Box>
        ) : null}
        <Table.Root size="sm" minW={tableMinWidth} bg="white">
          <Table.Header>
            <Table.Row>{columns.map(renderHeaderCell)}</Table.Row>
          </Table.Header>
          <Table.Body>
            {loading ? (
              Array.from({ length: loadingRows }, (_, rowIndex) => (
                <Table.Row key={rowIndex}>
                  {columns.map((column) => (
                    <Table.Cell key={column.key}>
                      <Skeleton height="14px" width="80%" />
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))
            ) : (
              rows.map((row, index) => (
                <Table.Row key={getRowKey(row, index)}>
                  {columns.map((column) => (
                    <Table.Cell
                      key={column.key}
                      textAlign={column.align ?? "left"}
                      verticalAlign="middle"
                    >
                      {column.render(row)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))
            )}
          </Table.Body>
        </Table.Root>
      </Box>

      {pagination ? <Box w="100%" mt={3}>{pagination}</Box> : null}
    </Box>
  );
}
