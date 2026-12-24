import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkItem, WorkResourceDbRow } from "../types";

const getResourcesForWorks = vi.fn();
const getWorkResources = vi.fn();
vi.mock("../api", () => ({
  getResourcesForWorks: (...args: unknown[]) => getResourcesForWorks(...args),
  getWorkResources: (...args: unknown[]) => getWorkResources(...args),
}));

import {
  aggregateResources,
  buildAllWorksReportCsv,
  buildWorkCsvRows,
  buildWorkReportCsv,
  WORK_REPORT_HEADERS,
} from "./report";

function work(overrides: Partial<WorkItem> = {}): WorkItem {
  return {
    id: "w1",
    work_name: "Bridge",
    tender_id: 7,
    cost: 1000,
    applied_difference: 0,
    final_amount: 1000,
    work_date: "2024-06-01",
    validity: 12,
    ...overrides,
  };
}

function resource(
  overrides: Partial<WorkResourceDbRow> = {}
): WorkResourceDbRow {
  return {
    resource_name: "Cement",
    resource_type: "OPC",
    resource_unit: "bag",
    quantity_used: 10,
    ...overrides,
  };
}

describe("work report service", () => {
  beforeEach(() => {
    getResourcesForWorks.mockReset();
    getWorkResources.mockReset();
  });

  it("aggregates resources by name, type and unit", () => {
    const result = aggregateResources([
      resource(),
      resource({ quantity_used: 5 }),
      resource({ resource_unit: "kg", quantity_used: 3 }),
      resource({ resource_name: null, resource_type: null, resource_unit: null, quantity_used: null }),
    ]);
    expect(result).toEqual([
      { resource_name: "Cement", resource_type: "OPC", resource_unit: "bag", quantity: 15 },
      { resource_name: "Cement", resource_type: "OPC", resource_unit: "kg", quantity: 3 },
      { resource_name: "-", resource_type: "-", resource_unit: "-", quantity: 0 },
    ]);
  });

  it("builds CSV rows with one placeholder row when there are no resources", () => {
    const rows = buildWorkCsvRows(work(), []);
    expect(rows).toEqual([["Bridge", 7, 1000, 1000, "-", "-", "-", "-"]]);
  });

  it("repeats the work columns only on the first resource row", () => {
    const rows = buildWorkCsvRows(work(), [resource(), resource({ resource_unit: "kg" })]);
    expect(rows).toHaveLength(2);
    expect(rows[0].slice(0, 4)).toEqual(["Bridge", 7, 1000, 1000]);
    expect(rows[1].slice(0, 4)).toEqual(["", "", "", ""]);
    expect(rows[1][7]).toBe("kg");
  });

  it("builds a report for one work via a single fetch", async () => {
    getWorkResources.mockResolvedValue([resource()]);
    const csv = await buildWorkReportCsv(work());
    expect(getWorkResources).toHaveBeenCalledWith("w1");
    expect(csv.split("\r\n")[0]).toBe(WORK_REPORT_HEADERS.join(","));
    expect(csv).toContain("Bridge,7,1000,1000,Cement,OPC,10,bag");
  });

  it("builds the all-works report with one batched resource query", async () => {
    getResourcesForWorks.mockResolvedValue([
      resource({ work_item_id: "w1" }),
      resource({ work_item_id: "w2", resource_name: "Steel", quantity_used: 2 }),
      resource({ resource_name: "Orphan" }),
    ]);

    const csv = await buildAllWorksReportCsv([
      work(),
      work({ id: "w2", work_name: "Tunnel" }),
      work({ id: "w3", work_name: "Empty" }),
    ]);

    expect(getResourcesForWorks).toHaveBeenCalledTimes(1);
    expect(getResourcesForWorks).toHaveBeenCalledWith(["w1", "w2", "w3"]);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe(WORK_REPORT_HEADERS.join(","));
    expect(lines.filter((line) => line.startsWith("Bridge"))).toHaveLength(1);
    expect(lines.filter((line) => line.startsWith("Tunnel"))).toHaveLength(1);
    expect(lines.find((line) => line.startsWith("Empty"))).toBe(
      "Empty,7,1000,1000,'-,'-,'-,'-"
    );
  });
});
