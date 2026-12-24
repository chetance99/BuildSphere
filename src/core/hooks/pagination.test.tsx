import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { usePagination, useUrlPagination } from "./pagination";

describe("usePagination", () => {
  it("computes ranges and clamps the page", () => {
    const { result } = renderHook(() =>
      usePagination({ totalItems: 23, initialPageSize: 10 })
    );
    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(3);
    expect(result.current.startIndex).toBe(0);
    expect(result.current.endIndex).toBe(10);
    expect(result.current.canPreviousPage).toBe(false);
    expect(result.current.canNextPage).toBe(true);

    act(() => result.current.setPage(2));
    expect(result.current.startIndex).toBe(10);
    expect(result.current.endIndex).toBe(20);

    act(() => result.current.setPage(99));
    expect(result.current.page).toBe(3);
    expect(result.current.endIndex).toBe(23);

    act(() => result.current.setPage(-4));
    expect(result.current.page).toBe(1);
  });

  it("resets to page 1 when the reset key changes", () => {
    const { result, rerender } = renderHook(
      ({ resetKey }) =>
        usePagination({ totalItems: 100, initialPageSize: 10, resetKey }),
      { initialProps: { resetKey: "a" } }
    );
    act(() => result.current.setPage(5));
    expect(result.current.page).toBe(5);

    rerender({ resetKey: "b" });
    expect(result.current.page).toBe(1);
  });

  it("resets to page 1 when the page size changes", () => {
    const { result } = renderHook(() =>
      usePagination({ totalItems: 100, initialPageSize: 10 })
    );
    act(() => result.current.setPage(3));
    act(() => result.current.setPageSize(25));
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(25);
    expect(result.current.pageCount).toBe(4);
  });

  it("clamps the page when the item count shrinks", () => {
    const { result, rerender } = renderHook(
      ({ totalItems }) => usePagination({ totalItems, initialPageSize: 10 }),
      { initialProps: { totalItems: 50 } }
    );
    act(() => result.current.setPage(5));
    expect(result.current.page).toBe(5);

    rerender({ totalItems: 12 });
    expect(result.current.page).toBe(2);
    expect(result.current.endIndex).toBe(12);
  });

  it("handles an empty list", () => {
    const { result } = renderHook(() =>
      usePagination({ totalItems: 0, initialPageSize: 10 })
    );
    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(1);
    expect(result.current.startIndex).toBe(0);
    expect(result.current.endIndex).toBe(0);
  });
});

function wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter initialEntries={["/works?page=2&pageSize=25"]}>{children}</MemoryRouter>;
}

describe("useUrlPagination", () => {
  it("reads page and page size from the URL", () => {
    const { result } = renderHook(
      () =>
        useUrlPagination({ totalItems: 100, defaultPageSize: 10 }),
      { wrapper }
    );
    expect(result.current.page).toBe(2);
    expect(result.current.pageSize).toBe(25);
    expect(result.current.startIndex).toBe(25);
    expect(result.current.endIndex).toBe(50);
  });

  it("writes page changes into the URL and removes defaults", () => {
    const { result } = renderHook(
      () => ({
        pagination: useUrlPagination({ totalItems: 100, defaultPageSize: 10 }),
        location: useLocation(),
      }),
      { wrapper }
    );

    act(() => result.current.pagination.setPage(3));
    expect(result.current.location.search).toBe("?page=3&pageSize=25");

    act(() => result.current.pagination.setPageSize(10));
    expect(result.current.location.search).toBe("");

    act(() => result.current.pagination.setPage(1));
    expect(result.current.location.search).toBe("");
  });

  it("falls back to the default size for unsupported page sizes", () => {
    function invalidWrapper({ children }: { children: ReactNode }) {
      return (
        <MemoryRouter initialEntries={["/works?pageSize=999"]}>
          {children}
        </MemoryRouter>
      );
    }
    const { result } = renderHook(
      () => useUrlPagination({ totalItems: 30, defaultPageSize: 10 }),
      { wrapper: invalidWrapper }
    );
    expect(result.current.pageSize).toBe(10);
    expect(result.current.pageCount).toBe(3);
  });
});
