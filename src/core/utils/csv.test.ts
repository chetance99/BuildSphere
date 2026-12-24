import { describe, expect, it } from "vitest";
import { escapeCsvCell, toCsv } from "./csv";

describe("escapeCsvCell", () => {
  it("returns empty text for nullish values", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("quotes cells containing commas, quotes or newlines", () => {
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("prefixes formula-like cells to prevent CSV injection", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+91 999")).toBe("'+91 999");
    expect(escapeCsvCell("-10")).toBe("'-10");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
    expect(escapeCsvCell("  =hidden")).toBe("'  =hidden");
  });

  it("leaves plain values untouched", () => {
    expect(escapeCsvCell("Work A")).toBe("Work A");
    expect(escapeCsvCell(42)).toBe("42");
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF", () => {
    expect(
      toCsv([
        ["Name", "Amount"],
        ["Alpha", 100],
        ["Beta, Inc", 250],
      ])
    ).toBe('Name,Amount\r\nAlpha,100\r\n"Beta, Inc",250');
  });
});
