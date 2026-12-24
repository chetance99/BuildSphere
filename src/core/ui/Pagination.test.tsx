import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/utils";
import { Pagination } from "./Pagination";

function setup(overrides: Partial<Parameters<typeof Pagination>[0]> = {}) {
  const onPageChange = vi.fn();
  const onPageSizeChange = vi.fn();
  renderWithProviders(
    <Pagination
      page={2}
      pageCount={5}
      pageSize={10}
      totalItems={43}
      startIndex={10}
      endIndex={20}
      itemLabel="works"
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      {...overrides}
    />
  );
  return { onPageChange, onPageSizeChange };
}

describe("Pagination", () => {
  it("renders the visible range and total count", () => {
    setup();
    expect(screen.getByText(/Showing/i)).toHaveTextContent(
      "Showing 11–20 of 43 works"
    );
  });

  it("renders nothing when there are no items", () => {
    const { container } = renderWithProviders(
      <Pagination
        page={1}
        pageCount={1}
        pageSize={10}
        totalItems={0}
        startIndex={0}
        endIndex={0}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("navigates to the next, previous, first and last pages", async () => {
    const user = userEvent.setup();
    const { onPageChange } = setup();

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    await user.click(screen.getByRole("button", { name: "Previous page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);

    await user.click(screen.getByRole("button", { name: "Last page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(5);

    await user.click(screen.getByRole("button", { name: "First page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it("marks the current page and jumps to a numbered page", async () => {
    const user = userEvent.setup();
    const { onPageChange } = setup();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    await user.click(screen.getByRole("button", { name: "Page 4" }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("disables navigation at the boundaries", () => {
    setup({ page: 1, pageCount: 1, totalItems: 5, startIndex: 0, endIndex: 5 });
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "First page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Last page" })).toBeDisabled();
  });

  it("changes page size", async () => {
    const user = userEvent.setup();
    const { onPageSizeChange } = setup();
    await user.selectOptions(screen.getByLabelText("Rows per page"), "25");
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });
});
