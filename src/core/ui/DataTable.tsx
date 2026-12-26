import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/core/lib/utils";
import { EmptyState } from "./EmptyState";
import { Card } from "./primitives/card";
import { Skeleton } from "./primitives/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./primitives/table";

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

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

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
    const SortIcon = !active ? ArrowUpDown : sort?.direction === "asc" ? ArrowUp : ArrowDown;

    return (
      <TableHead
        key={column.key}
        style={{ width: column.width }}
        className={cn("px-3 text-xs text-muted-foreground", ALIGN[column.align ?? "left"])}
        aria-sort={ariaSort}
      >
        {column.sortable && sort ? (
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1 rounded-sm font-medium hover:text-foreground",
              active && "text-primary"
            )}
            onClick={() => sort.onSort(column.key)}
          >
            {column.header}
            <SortIcon className={cn("size-3", !active && "opacity-45")} aria-hidden="true" />
          </button>
        ) : (
          column.header
        )}
      </TableHead>
    );
  };

  const paginationSlot = pagination ? <div className="mt-3 w-full">{pagination}</div> : null;

  if (!loading && rows.length === 0) {
    return (
      <div className="w-full">
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
        {paginationSlot}
      </div>
    );
  }

  return (
    <div className="w-full">
      {renderMobileCard ? (
        <div className="flex flex-col gap-3 md:hidden">
          {loading
            ? Array.from({ length: Math.min(loadingRows, 3) }, (_, index) => (
                <Card key={index} className="gap-2 px-4">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-3 w-2/5" />
                  <Skeleton className="h-3 w-3/4" />
                </Card>
              ))
            : rows.map((row, index) => (
                <Card key={getRowKey(row, index)} className="block px-4">
                  {renderMobileCard(row)}
                </Card>
              ))}
        </div>
      ) : null}

      <div
        className={cn(
          "w-full overflow-hidden rounded-lg border bg-card",
          renderMobileCard && "hidden md:block"
        )}
        aria-busy={loading || undefined}
      >
        {loading ? (
          <div className="sr-only" role="status">
            {loadingLabel}
          </div>
        ) : null}
        <Table style={{ minWidth: tableMinWidth }}>
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">{columns.map(renderHeaderCell)}</TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: loadingRows }, (_, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {columns.map((column) => (
                      <TableCell key={column.key} className="px-3 py-3">
                        <Skeleton className="h-3.5 w-4/5" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : rows.map((row, index) => (
                  <TableRow key={getRowKey(row, index)}>
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        className={cn(
                          "px-3 py-2.5 whitespace-normal",
                          ALIGN[column.align ?? "left"],
                          column.align === "right" && "tabular-nums"
                        )}
                      >
                        {column.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {paginationSlot}
    </div>
  );
}
