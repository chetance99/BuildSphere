import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../core/errors/toAppError";

const rpc = vi.fn();
vi.mock("../../core/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

import { saveAttendanceSheet } from "./api";

describe("saveAttendanceSheet", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it("sends upserts and deletions in one RPC call", async () => {
    rpc.mockResolvedValue({ error: null });
    await saveAttendanceSheet({
      date: "2024-06-10",
      siteId: "s1",
      rows: [
        {
          labourer_id: "l1",
          site_id: "s1",
          date: "2024-06-10",
          status: "present",
          overtime_hours: 0,
          note: null,
          updated_at: "2024-06-10T10:00:00.000Z",
        },
      ],
      deleteLabourerIds: ["l2"],
    });

    expect(rpc).toHaveBeenCalledWith("save_attendance_sheet", {
      p_date: "2024-06-10",
      p_site_id: "s1",
      p_rows: [expect.objectContaining({ labourer_id: "l1" })],
      p_delete_labourer_ids: ["l2"],
    });
  });

  it("does nothing when there is nothing to save or delete", async () => {
    await saveAttendanceSheet({
      date: "2024-06-10",
      siteId: "s1",
      rows: [],
      deleteLabourerIds: [],
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("throws an AppError on RPC failure", async () => {
    rpc.mockResolvedValue({ error: { message: "failed", code: "XX000" } });
    await expect(
      saveAttendanceSheet({
        date: "2024-06-10",
        siteId: "s1",
        rows: [],
        deleteLabourerIds: ["l1"],
      })
    ).rejects.toBeInstanceOf(AppError);
  });
});
