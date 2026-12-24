import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../core/errors/toAppError";

const rpc = vi.fn();
vi.mock("../../core/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

import {
  buildFinancesPayload,
  buildResourcesPayload,
  saveWorkWithChildren,
} from "./api";

describe("work payload builders", () => {
  it("skips empty resource rows and normalizes valid rows", () => {
    const rows = buildResourcesPayload([
      {
        name: " Cement ",
        type: " OPC ",
        unit: " bag ",
        quantity: "12.5",
        resource_added_date: "2024-06-01",
      },
      {
        name: "",
        type: "",
        unit: "",
        quantity: "",
        resource_added_date: "",
      },
    ]);
    expect(rows).toEqual([
      {
        name: "Cement",
        type: "OPC",
        unit: "bag",
        quantity: 12.5,
        added_date: "2024-06-01",
      },
    ]);
  });

  it("rejects resource rows without a name or with non-positive quantity", () => {
    expect(() =>
      buildResourcesPayload([
        {
          name: "",
          type: "OPC",
          unit: "bag",
          quantity: "1",
          resource_added_date: "2024-06-01",
        },
      ])
    ).toThrow("Select a resource");
    expect(() =>
      buildResourcesPayload([
        {
          name: "Cement",
          type: "OPC",
          unit: "bag",
          quantity: "0",
          resource_added_date: "2024-06-01",
        },
      ])
    ).toThrow("quantity greater than 0");
  });

  it("computes pending amount and validates bills", () => {
    const rows = buildFinancesPayload([
      {
        submitted_bill: "1000",
        submitted_date: "2024-06-01",
        approved_bill: "700",
        approved_date: "2024-06-10",
        pending_amount: "",
      },
      {
        submitted_bill: "500",
        submitted_date: "",
        approved_bill: "",
        approved_date: "",
        pending_amount: "",
      },
    ]);
    expect(rows).toEqual([
      {
        submitted_bill: 1000,
        submitted_date: "2024-06-01",
        approved_bill: 700,
        approved_date: "2024-06-10",
        pending_amount: 300,
      },
      {
        submitted_bill: 500,
        submitted_date: null,
        approved_bill: null,
        approved_date: null,
        pending_amount: 500,
      },
    ]);
  });

  it("rejects invalid bills", () => {
    const base = {
      submitted_bill: "100",
      submitted_date: "2024-06-01",
      approved_bill: "90",
      approved_date: "2024-06-02",
      pending_amount: "",
    };
    expect(() =>
      buildFinancesPayload([{ ...base, approved_bill: "200" }])
    ).toThrow("Approved bill cannot exceed submitted bill");
    expect(() =>
      buildFinancesPayload([{ ...base, submitted_bill: "-1" }])
    ).toThrow("Submitted bill must be 0 or greater");
    expect(() =>
      buildFinancesPayload([
        { ...base, submitted_date: "2024-06-10", approved_date: "2024-06-01" },
      ])
    ).toThrow("Approved date cannot be before submitted date");
  });
});

describe("saveWorkWithChildren", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  const item = {
    work_name: "Road work",
    tender_id: 10,
    cost: 1000,
    applied_difference: 5,
    final_amount: 1050,
    work_date: "2024-06-01",
    validity: 12,
  };

  it("calls the atomic RPC and returns the saved id", async () => {
    rpc.mockResolvedValue({ data: "work-1", error: null });
    const id = await saveWorkWithChildren({
      isNew: true,
      item,
      resources: [],
      finances: [],
    });
    expect(id).toBe("work-1");
    expect(rpc).toHaveBeenCalledWith("save_work_with_children", {
      p_work_id: null,
      p_is_new: true,
      p_item: item,
      p_resources: [],
      p_finances: [],
    });
  });

  it("surfaces RPC errors as AppError", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "boom", code: "XX000" },
    });
    await expect(
      saveWorkWithChildren({
        isNew: false,
        workId: "work-1",
        item,
        resources: [],
        finances: [],
      })
    ).rejects.toBeInstanceOf(AppError);
  });

  it("fails when the RPC returns no id", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(
      saveWorkWithChildren({
        isNew: true,
        item,
        resources: [],
        finances: [],
      })
    ).rejects.toThrow("no work id");
  });

  it("requires a work id for updates", async () => {
    await expect(
      saveWorkWithChildren({
        isNew: false,
        item,
        resources: [],
        finances: [],
      })
    ).rejects.toThrow("missing work id");
    expect(rpc).not.toHaveBeenCalled();
  });
});
