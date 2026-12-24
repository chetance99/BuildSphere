import { describe, expect, it } from "vitest";
import {
  hasErrors,
  isValidEmail,
  isValidPhone,
  validateNonNegativeNumber,
  validatePositiveNumber,
  validateRequired,
  validateSignIn,
} from "./validation";

describe("core validation", () => {
  it("validates emails", () => {
    expect(isValidEmail("site@example.com")).toBe(true);
    expect(isValidEmail("  site@example.com  ")).toBe(true);
    expect(isValidEmail("site@")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });

  it("validates phone numbers", () => {
    expect(isValidPhone("+91 98765 43210")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
    expect(isValidPhone("abc-defg")).toBe(false);
  });

  it("validates required fields", () => {
    expect(validateRequired("  ", "Name")).toBe("Name is required");
    expect(validateRequired("Site A", "Name")).toBeUndefined();
  });

  it("validates positive numbers", () => {
    expect(validatePositiveNumber("", "Quantity")).toBe("Quantity is required");
    expect(validatePositiveNumber("abc", "Quantity")).toBe(
      "Quantity must be a number"
    );
    expect(validatePositiveNumber("0", "Quantity")).toBe(
      "Quantity must be greater than 0"
    );
    expect(validatePositiveNumber("2.5", "Quantity")).toBeUndefined();
  });

  it("validates non-negative numbers", () => {
    expect(validateNonNegativeNumber("-1", "Bill")).toBe(
      "Bill cannot be negative"
    );
    expect(validateNonNegativeNumber("0", "Bill")).toBeUndefined();
    expect(validateNonNegativeNumber("12.5", "Bill")).toBeUndefined();
  });

  it("validates sign-in input", () => {
    expect(validateSignIn("", "")).toEqual({
      email: "Email is required",
      password: "Password is required",
    });
    expect(validateSignIn("bad", "secret")).toEqual({
      email: "Enter a valid email address",
    });
    expect(validateSignIn("a@b.co", "secret")).toEqual({});
  });

  it("detects whether an error map has any messages", () => {
    expect(hasErrors({ name: undefined })).toBe(false);
    expect(hasErrors({ name: undefined, cost: "Required" })).toBe(true);
  });
});
