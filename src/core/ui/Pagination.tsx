import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { PAGE_SIZE_OPTIONS } from "../hooks/pagination";
import { getPaginationItems } from "./paginationItems";
import { Button } from "./primitives/button";
import { NativeSelect, NativeSelectOption } from "./primitives/native-select";

interface PaginationProps {
  page: number;
  pageCount: number;
  pageSize: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
}

export function Pagination({
  page,
  pageCount,
  pageSize,
  totalItems,
  startIndex,
  endIndex,
  itemLabel = "items",
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const items = getPaginationItems(page, pageCount);
  const isFirst = page <= 1;
  const isLast = page >= pageCount;

  const step = (label: string, target: number, disabled: boolean, Icon: typeof ChevronLeft) => (
    <Button
      type="button"
      size="icon-sm"
      variant="outline"
      aria-label={label}
      disabled={disabled}
      onClick={() => onPageChange(target)}
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  return (
    <div className="flex w-full flex-col justify-between gap-2.5 lg:flex-row lg:items-center lg:gap-4">
      <p className="shrink-0 text-xs text-muted-foreground" aria-live="polite">
        Showing{" "}
        <strong className="font-medium text-foreground">
          {startIndex + 1}–{endIndex}
        </strong>{" "}
        of <strong className="font-medium text-foreground">{totalItems}</strong> {itemLabel}
      </p>

      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:gap-3 lg:w-auto">
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs whitespace-nowrap text-muted-foreground">Rows</span>
          <NativeSelect
            size="sm"
            className="w-18"
            aria-label="Rows per page"
            value={String(pageSize)}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizeOptions.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {option}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <nav aria-label="Pagination" className="ml-auto lg:ml-0">
          <div className="flex flex-wrap items-center justify-center gap-1">
            {step("First page", 1, isFirst, ChevronsLeft)}
            {step("Previous page", page - 1, isFirst, ChevronLeft)}
            {items.map((item) =>
              typeof item === "number" ? (
                <Button
                  key={item}
                  type="button"
                  size="icon-sm"
                  variant={item === page ? "default" : "ghost"}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </Button>
              ) : (
                <span key={item} className="px-1 text-sm text-muted-foreground" aria-hidden="true">
                  …
                </span>
              )
            )}
            {step("Next page", page + 1, isLast, ChevronRight)}
            {step("Last page", pageCount, isLast, ChevronsRight)}
          </div>
        </nav>
      </div>
    </div>
  );
}
