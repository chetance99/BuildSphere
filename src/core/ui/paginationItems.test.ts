import { describe, expect, it } from "vitest";
import { getPaginationItems } from "./paginationItems";

describe("getPaginationItems", () => {
  it("returns nothing for an empty page count", () => {
    expect(getPaginationItems(1, 0)).toEqual([]);
  });

  it("lists every page when there are seven or fewer pages", () => {
    expect(getPaginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("adds an ellipsis near the start", () => {
    expect(getPaginationItems(1, 12)).toEqual([
      1, 2, 3, 4, "ellipsis-end", 12,
    ]);
  });

  it("adds ellipses on both sides in the middle", () => {
    expect(getPaginationItems(6, 12)).toEqual([
      1,
      "ellipsis-start",
      5,
      6,
      7,
      "ellipsis-end",
      12,
    ]);
  });

  it("adds an ellipsis near the end", () => {
    expect(getPaginationItems(12, 12)).toEqual([
      1, "ellipsis-start", 9, 10, 11, 12,
    ]);
  });

  it("clamps out-of-range current pages safely", () => {
    expect(getPaginationItems(99, 3)).toEqual([1, 2, 3]);
    expect(getPaginationItems(-5, 3)).toEqual([1, 2, 3]);
  });
});
