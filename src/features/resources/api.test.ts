import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../core/errors/toAppError";

const rpc = vi.fn();
vi.mock("../../core/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

import { addStock, transferResource } from "./api";

describe("resource stock RPCs", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it("rejects non-positive stock quantities before calling the RPC", async () => {
    await expect(
      addStock({
        resourceId: "r1",
        siteId: "s1",
        type: "OPC",
        unit: "bag",
        quantity: 0,
      })
    ).rejects.toThrow("Quantity must be greater than 0");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("increments stock through add_resource_stock", async () => {
    rpc.mockResolvedValue({ error: null });
    await addStock({
      resourceId: "r1",
      siteId: "s1",
      type: "OPC",
      unit: "bag",
      quantity: 12,
    });
    expect(rpc).toHaveBeenCalledWith("add_resource_stock", {
      p_resource_id: "r1",
      p_site_id: "s1",
      p_type: "OPC",
      p_unit: "bag",
      p_quantity: 12,
    });
  });

  it("throws AppError when add_resource_stock fails", async () => {
    rpc.mockResolvedValue({ error: { message: "nope", code: "XX000" } });
    await expect(
      addStock({
        resourceId: "r1",
        siteId: "s1",
        type: "OPC",
        unit: "bag",
        quantity: 1,
      })
    ).rejects.toBeInstanceOf(AppError);
  });

  it("calls transfer_resource with mapped parameters", async () => {
    rpc.mockResolvedValue({ error: null });
    await transferResource({
      resourceId: "r1",
      type: "OPC",
      unit: "bag",
      fromSiteId: "s1",
      toSiteId: "s2",
      quantity: 5,
    });
    expect(rpc).toHaveBeenCalledWith("transfer_resource", {
      p_resource_id: "r1",
      p_type: "OPC",
      p_unit: "bag",
      p_from_site: "s1",
      p_to_site: "s2",
      p_quantity: 5,
    });
  });
});
