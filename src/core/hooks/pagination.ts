import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// Effects here only synchronise URL query state (an external system).
import { useSearchParams } from "react-router-dom";

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export interface PaginationControls {
  page: number;
  pageSize: number;
  pageCount: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
}

function getPageCount(totalItems: number, pageSize: number): number {
  return Math.max(1, Math.ceil(Math.max(0, totalItems) / pageSize));
}

function clampPage(page: number, pageCount: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(1, Math.trunc(page)), pageCount);
}

function buildControls(
  page: number,
  pageSize: number,
  totalItems: number,
  setPage: (page: number) => void,
  setPageSize: (pageSize: number) => void
): PaginationControls {
  const pageCount = getPageCount(totalItems, pageSize);
  const currentPage = clampPage(page, pageCount);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize;
  const endIndex = Math.min(totalItems, startIndex + pageSize);

  return {
    page: currentPage,
    pageSize,
    pageCount,
    totalItems,
    startIndex,
    endIndex,
    canPreviousPage: currentPage > 1,
    canNextPage: currentPage < pageCount,
    setPage: (nextPage: number) => setPage(clampPage(nextPage, pageCount)),
    setPageSize,
  };
}

interface UsePaginationOptions {
  totalItems: number;
  initialPageSize?: number;
  resetKey?: string | number;
}

export function usePagination({
  totalItems,
  initialPageSize = DEFAULT_PAGE_SIZE,
  resetKey = "",
}: UsePaginationOptions): PaginationControls {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [previousResetKey, setPreviousResetKey] = useState(resetKey);

  const pageCount = getPageCount(totalItems, pageSize);
  const currentPage = clampPage(page, pageCount);

  // Adjust derived state during render instead of in an effect.
  if (previousResetKey !== resetKey) {
    setPreviousResetKey(resetKey);
    setPageState(1);
  } else if (page !== currentPage) {
    setPageState(currentPage);
  }

  const setPage = useCallback(
    (nextPage: number) => {
      setPageState(clampPage(nextPage, getPageCount(totalItems, pageSize)));
    },
    [totalItems, pageSize]
  );

  const setPageSize = useCallback((nextPageSize: number) => {
    setPageSizeState(nextPageSize);
    setPageState(1);
  }, []);

  return useMemo(
    () => buildControls(currentPage, pageSize, totalItems, setPage, setPageSize),
    [currentPage, pageSize, totalItems, setPage, setPageSize]
  );
}

interface UseUrlPaginationOptions {
  totalItems: number;
  defaultPageSize?: number;
  resetKey?: string | number;
}

/**
 * URL-driven pagination for list pages. `page` and `pageSize` live in the
 * query string so browser navigation and shared links preserve the view.
 */
export function useUrlPagination({
  totalItems,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  resetKey = "",
}: UseUrlPaginationOptions): PaginationControls {
  const [searchParams, setSearchParams] = useSearchParams();
  const previousResetKey = useRef(resetKey);

  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawPageSize = Number(searchParams.get("pageSize") ?? String(defaultPageSize));
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(rawPageSize)
    ? rawPageSize
    : defaultPageSize;
  const pageCount = getPageCount(totalItems, pageSize);
  const currentPage = clampPage(rawPage, pageCount);

  const updateParams = useCallback(
    (nextPage: number, nextPageSize: number) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (nextPage <= 1) next.delete("page");
          else next.set("page", String(nextPage));
          if (nextPageSize === defaultPageSize) next.delete("pageSize");
          else next.set("pageSize", String(nextPageSize));
          return next;
        },
        { replace: true }
      );
    },
    [defaultPageSize, setSearchParams]
  );

  useEffect(() => {
    if (previousResetKey.current !== resetKey) {
      previousResetKey.current = resetKey;
      updateParams(1, pageSize);
    }
  }, [pageSize, resetKey, updateParams]);

  useEffect(() => {
    if (totalItems > 0 && rawPage !== currentPage) {
      updateParams(currentPage, pageSize);
    }
  }, [currentPage, pageSize, rawPage, totalItems, updateParams]);

  const setPage = useCallback(
    (nextPage: number) => {
      updateParams(clampPage(nextPage, pageCount), pageSize);
    },
    [pageCount, pageSize, updateParams]
  );

  const setPageSize = useCallback(
    (nextPageSize: number) => {
      updateParams(1, nextPageSize);
    },
    [updateParams]
  );

  return useMemo(
    () => buildControls(currentPage, pageSize, totalItems, setPage, setPageSize),
    [currentPage, pageSize, totalItems, setPage, setPageSize]
  );
}
