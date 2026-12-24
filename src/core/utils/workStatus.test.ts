import { describe, expect, it } from "vitest";
import {
  getWorkExpiryDate,
  getWorkStatus,
  WORK_STATUS_LABELS,
} from "./workStatus";

describe("work status", () => {
  const now = new Date(2024, 5, 15);

  it("returns null expiry when date or validity is missing", () => {
    expect(getWorkExpiryDate({ work_date: null, validity: 12 })).toBeNull();
    expect(getWorkExpiryDate({ work_date: "2024-01-01", validity: null })).toBeNull();
  });

  it("calculates expiry by adding validity months", () => {
    const expiry = getWorkExpiryDate({ work_date: "2024-01-31", validity: 1 });
    expect(expiry && expiry.getMonth()).toBe(1);
    expect(expiry && expiry.getDate()).toBe(29);
  });

  it("classifies active works beyond 30 days", () => {
    expect(
      getWorkStatus({ work_date: "2024-01-01", validity: 12 }, now)
    ).toBe("active");
  });

  it("classifies works expiring within 30 days", () => {
    expect(
      getWorkStatus({ work_date: "2023-07-01", validity: 12 }, now)
    ).toBe("expiring");
    expect(
      getWorkStatus({ work_date: "2023-06-15", validity: 12 }, now)
    ).toBe("expiring");
  });

  it("classifies past dates as expired and missing dates as unscheduled", () => {
    expect(
      getWorkStatus({ work_date: "2023-01-01", validity: 12 }, now)
    ).toBe("expired");
    expect(getWorkStatus({ work_date: null, validity: 12 }, now)).toBe(
      "unscheduled"
    );
  });

  it("exposes labels for every status", () => {
    expect(Object.values(WORK_STATUS_LABELS)).toEqual([
      "Active",
      "Expiring",
      "Expired",
      "Unscheduled",
    ]);
  });
});
