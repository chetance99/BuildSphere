import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/utils";
import { DataTable, type DataTableColumn } from "./DataTable";

interface Row {
  id: string;
  name: string;
  amount: number;
}

const rows: Row[] = [
  { id: "1", name: "Alpha", amount: 100 },
  { id: "2", name: "Beta", amount: 50 },
];

const columns: DataTableColumn<Row>[] = [
  { key: "name", header: "Name", sortable: true, render: (row) => row.name },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    align: "right",
    render: (row) => row.amount,
  },
];

describe("DataTable", () => {
  it("renders rows and columns", () => {
    renderWithProviders(
      <DataTable columns={columns} rows={rows} getRowKey={(row) => row.id} />
    );
    expect(screen.getByRole("columnheader", { name: /Name/ })).toBeInTheDocument();
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });

  it("renders a skeleton loading state with a status label", () => {
    const { container } = renderWithProviders(
      <DataTable
        columns={columns}
        rows={[]}
        getRowKey={(row) => row.id}
        loading
        loadingLabel="Loading works..."
        loadingRows={3}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading works...");
    expect(container.querySelectorAll("tbody tr")).toHaveLength(3);
  });

  it("shows an empty state and action when there are no rows", () => {
    renderWithProviders(
      <DataTable
        columns={columns}
        rows={[]}
        getRowKey={(row) => row.id}
        emptyTitle="No works"
        emptyDescription="Create one"
        emptyAction={<button type="button">Create</button>}
      />
    );
    expect(screen.getByText("No works")).toBeInTheDocument();
    expect(screen.getByText("Create one")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeInTheDocument();
  });

  it("exposes aria-sort and calls onSort when a header is clicked", async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    renderWithProviders(
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
        sort={{ key: "name", direction: "asc", onSort }}
      />
    );

    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("columnheader", { name: /Amount/ })).toHaveAttribute(
      "aria-sort",
      "none"
    );

    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(onSort).toHaveBeenCalledWith("name");
  });

  it("renders mobile cards and pagination slot", () => {
    renderWithProviders(
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
        renderMobileCard={(row) => <div>Mobile {row.name}</div>}
        pagination={<div>Pagination slot</div>}
      />
    );
    expect(screen.getByText("Mobile Alpha")).toBeInTheDocument();
    expect(screen.getByText("Mobile Beta")).toBeInTheDocument();
    expect(screen.getAllByText("Pagination slot")).toHaveLength(1);
  });
});
