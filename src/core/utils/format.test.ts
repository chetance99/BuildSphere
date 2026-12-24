import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonthsClamped,
  daysBetweenInclusive,
  formatBytes,
  formatCompactNumber,
  formatCurrency,
  formatIndianNumber,
  parseISODate,
  toISODate,
} from "./format";

describe("format utilities", () => {
  it("formats Indian numbers and currencies with fallbacks", () => {
    expect(formatIndianNumber(1234567.891)).toBe("12,34,567.89");
    expect(formatIndianNumber(null)).toBe("-");
    expect(formatIndianNumber("not-a-number", "N/A")).toBe("N/A");
    expect(formatCurrency(1500)).toBe("₹1,500");
    expect(formatCurrency(null)).toBe("—");
  });

  it("formats compact numbers and invalid values", () => {
    expect(formatCompactNumber(1500)).toContain("1.5");
    expect(formatCompactNumber(Number.NaN)).toBe("0");
  });

  it("formats bytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.00 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.00 MB");
    expect(formatBytes(12 * 1024 * 1024)).toBe("12.0 MB");
  });

  it("parses and serialises ISO dates using local time", () => {
    const date = parseISODate("2024-02-29");
    expect(date).not.toBeNull();
    expect(toISODate(date as Date)).toBe("2024-02-29");
    expect(parseISODate("not-a-date")).toBeNull();
    expect(parseISODate("")).toBeNull();
  });

  it("adds days without mutating the input date", () => {
    const start = new Date(2024, 1, 28);
    expect(toISODate(addDays(start, 2))).toBe("2024-03-01");
    expect(toISODate(start)).toBe("2024-02-28");
  });

  it("clamps month addition to the last day of shorter months", () => {
    const jan31 = new Date(2024, 0, 31);
    expect(toISODate(addMonthsClamped(jan31, 1))).toBe("2024-02-29");
    expect(toISODate(addMonthsClamped(new Date(2023, 0, 31), 1))).toBe(
      "2023-02-28"
    );
    expect(toISODate(addMonthsClamped(new Date(2024, 0, 31), 13))).toBe(
      "2025-02-28"
    );
  });

  it("counts inclusive days between ISO dates", () => {
    expect(daysBetweenInclusive("2024-01-01", "2024-01-01")).toBe(1);
    expect(daysBetweenInclusive("2024-01-01", "2024-01-10")).toBe(10);
    expect(daysBetweenInclusive("bad", "2024-01-10")).toBe(0);
  });
});
