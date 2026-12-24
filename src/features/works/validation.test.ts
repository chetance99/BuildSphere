import { describe, expect, it } from "vitest";
import type { BillRow, WorkResourceRow } from "./types";
import {
  hasRowErrors,
  isBillRowEmpty,
  isResourceRowEmpty,
  validateWorkFinances,
  validateWorkResources,
} from "./validation";

function resourceRow(overrides: Partial<WorkResourceRow> = {}): WorkResourceRow {
  return {
    name: "Cement",
    type: "OPC",
    unit: "bag",
    quantity: "10",
    resource_added_date: "2024-06-01",
    ...overrides,
  };
}

function billRow(overrides: Partial<BillRow> = {}): BillRow {
  return {
    submitted_bill: "1000",
    submitted_date: "2024-06-01",
    approved_bill: "800",
    approved_date: "2024-06-10",
    pending_amount: "200",
    ...overrides,
  };
}

describe("work row validation", () => {
  it("detects empty rows", () => {
    expect(isResourceRowEmpty(resourceRow({ name: " ", type: "", unit: "", quantity: "" }))).toBe(true);
    expect(isResourceRowEmpty(resourceRow())).toBe(false);
    expect(isBillRowEmpty(billRow({ submitted_bill: "", approved_bill: "", submitted_date: "", approved_date: "" }))).toBe(true);
    expect(isBillRowEmpty(billRow())).toBe(false);
  });

  it("skips empty resource rows and validates populated ones", () => {
    const errors = validateWorkResources([
      resourceRow({ name: " ", type: "", unit: "", quantity: "" }),
      resourceRow({ name: "" }),
      resourceRow({ quantity: "0" }),
      resourceRow(),
    ]);
    expect(errors[0]).toBeUndefined();
    expect(errors[1]).toEqual({ name: "Select a resource" });
    expect(errors[2]?.quantity).toBe("Quantity must be greater than 0");
    expect(errors[3]).toBeUndefined();
    expect(hasRowErrors(errors)).toBe(true);
    expect(hasRowErrors(validateWorkResources([resourceRow()]))).toBe(false);
  });

  it("validates bill amounts and dates", () => {
    const errors = validateWorkFinances([
      billRow({ submitted_bill: "" }),
      billRow({ submitted_bill: "-5" }),
      billRow({ submitted_bill: "100", approved_bill: "150" }),
      billRow({ submitted_bill: "100", approved_bill: "abc" }),
      billRow({ submitted_date: "2024-06-10", approved_date: "2024-06-01" }),
      billRow(),
    ]);
    expect(errors[0]).toEqual({ submitted_bill: "Submitted bill is required" });
    expect(errors[1]).toEqual({ submitted_bill: "Submitted bill cannot be negative" });
    expect(errors[2]).toEqual({
      approved_bill: "Approved bill cannot exceed submitted bill",
    });
    expect(errors[3]).toEqual({ approved_bill: "Approved bill must be a number" });
    expect(errors[4]).toEqual({
      approved_date: "Approved date cannot be before submitted date",
    });
    expect(errors[5]).toBeUndefined();
  });
});
