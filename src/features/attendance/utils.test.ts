import { describe, expect, it } from "vitest";
import type { AttendanceExportRow, Labourer } from "./types";
import {
  buildAttendanceSavePlan,
  buildLabourerSummaries,
  getDayWage,
  getManDays,
  validateDateRange,
  type AttendanceSheetRow,
} from "./utils";

const labourer: Labourer = {
  id: "l1",
  name: "Asha",
  phone: null,
  trade: "Mason",
  daily_wage: 800,
  site_id: "s1",
  site_name: "Site A",
  is_active: true,
  created_at: "2024-01-01",
};

function record(
  overrides: Partial<AttendanceExportRow> = {}
): AttendanceExportRow {
  return {
    id: "r1",
    labourer_id: "l1",
    site_id: "s1",
    date: "2024-06-01",
    status: "present",
    overtime_hours: 0,
    note: null,
    updated_at: "2024-06-01T00:00:00Z",
    ...overrides,
  };
}

describe("attendance calculations", () => {
  it("maps states to man-days", () => {
    expect(getManDays("present")).toBe(1);
    expect(getManDays("overtime")).toBe(1);
    expect(getManDays("half_day")).toBe(0.5);
    expect(getManDays("absent")).toBe(0);
  });

  it("computes day wages for each state", () => {
    expect(getDayWage(record(), 800)).toBe(800);
    expect(getDayWage(record({ status: "absent" }), 800)).toBe(0);
    expect(getDayWage(record({ status: "half_day" }), 800)).toBe(400);
    expect(
      getDayWage(record({ status: "overtime", overtime_hours: 2 }), 800)
    ).toBe(1000);
  });

  it("builds labourer summaries including overtime and unmapped rows", () => {
    const records = [
      record({ id: "1", date: "2024-06-01" }),
      record({ id: "2", date: "2024-06-02", status: "overtime", overtime_hours: 2 }),
      record({ id: "3", date: "2024-06-03", status: "half_day" }),
      record({ id: "4", date: "2024-06-04", status: "absent" }),
    ];
    const [summary] = buildLabourerSummaries([labourer], records, null);
    expect(summary.name).toBe("Asha");
    expect(summary.markedDays).toBe(4);
    expect(summary.present).toBe(1);
    expect(summary.absent).toBe(1);
    expect(summary.halfDays).toBe(1);
    expect(summary.overtimeDays).toBe(1);
    expect(summary.overtimeHours).toBe(2);
    expect(summary.manDays).toBe(2.5);
    expect(summary.attendancePercent).toBe(62.5);
    expect(summary.estimatedWages).toBe(2200);
  });

  it("respects the selected labourer filter", () => {
    const other = { ...labourer, id: "l2", name: "Ben" };
    const summaries = buildLabourerSummaries(
      [labourer, other],
      [record({ labourer_id: "l1" }), record({ id: "r2", labourer_id: "l2" })],
      ["l1"]
    );
    expect(summaries.map((item) => item.labourerId)).toEqual(["l1"]);
    expect(buildLabourerSummaries([labourer], [record()], [])).toEqual([]);
  });
});

describe("buildAttendanceSavePlan", () => {
  it("upserts marked rows and deletes existing cleared rows", () => {
    const now = new Date("2024-06-10T10:00:00Z");
    const rows: AttendanceSheetRow[] = [
      {
        labourerId: "l1",
        status: "overtime",
        overtimeHours: "3.5",
        note: "  evening  ",
        existing: true,
      },
      {
        labourerId: "l2",
        status: "present",
        overtimeHours: "5",
        note: "",
        existing: false,
      },
      {
        labourerId: "l3",
        status: "",
        overtimeHours: "",
        note: "",
        existing: true,
      },
      {
        labourerId: "l4",
        status: "",
        overtimeHours: "",
        note: "",
        existing: false,
      },
    ];

    const plan = buildAttendanceSavePlan(rows, "s1", "2024-06-10", now);
    expect(plan.deleteLabourerIds).toEqual(["l3"]);
    expect(plan.rows).toEqual([
      {
        labourer_id: "l1",
        site_id: "s1",
        date: "2024-06-10",
        status: "overtime",
        overtime_hours: 3.5,
        note: "evening",
        updated_at: "2024-06-10T10:00:00.000Z",
      },
      {
        labourer_id: "l2",
        site_id: "s1",
        date: "2024-06-10",
        status: "present",
        overtime_hours: 0,
        note: null,
        updated_at: "2024-06-10T10:00:00.000Z",
      },
    ]);
  });

  it("trims blank notes to null", () => {
    const plan = buildAttendanceSavePlan(
      [
        {
          labourerId: "l1",
          status: "absent",
          overtimeHours: "",
          note: "   ",
          existing: false,
        },
      ],
      "s1",
      "2024-06-10"
    );
    expect(plan.rows[0].note).toBeNull();
  });
});

describe("validateDateRange", () => {
  it("requires both dates", () => {
    expect(validateDateRange("", "2024-01-01")).toBe("From date is required");
    expect(validateDateRange("2024-01-01", "")).toBe("To date is required");
  });

  it("rejects reversed ranges", () => {
    expect(validateDateRange("2024-01-02", "2024-01-01")).toBe(
      "From date must be before To date"
    );
  });

  it("allows ranges up to one year", () => {
    expect(validateDateRange("2024-01-01", "2024-12-31")).toBeNull();
    expect(validateDateRange("2024-01-01", "2025-01-02")).toBe(
      "Date range cannot exceed 1 year"
    );
  });
});
