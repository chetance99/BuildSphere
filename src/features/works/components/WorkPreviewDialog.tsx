import { usePagination } from "../../../core/hooks/pagination";
import { EmptyState } from "../../../core/ui/EmptyState";
import { Modal } from "../../../core/ui/Modal";
import { Pagination } from "../../../core/ui/Pagination";
import { Spinner } from "../../../core/ui/primitives/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../core/ui/primitives/table";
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
      <p className="mb-3 font-medium">{title}</p>
      {loading ? (
        <div className="flex justify-center py-6">
          <Spinner className="size-6" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState compact title="No resources found" />
      ) : (
        <div>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead>Resource</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Total Quantity</TableHead>
                  <TableHead>Unit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedData.map((resource, index) => (
                  <TableRow
                    key={`${resource.resource_name}-${resource.resource_type}-${resource.resource_unit}-${index}`}
                  >
                    <TableCell className="whitespace-normal">{resource.resource_name}</TableCell>
                    <TableCell>{resource.resource_type}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatIndianNumber(resource.quantity, "0")}
                    </TableCell>
                    <TableCell>{resource.resource_unit}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-3">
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
          </div>
        </div>
      )}
    </Modal>
  );
}
