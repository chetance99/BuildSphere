import {
  validateNonNegativeNumber,
  validatePositiveNumber,
} from "../../core/utils/validation";
import type { BillRow, WorkResourceRow } from "./types";

export interface WorkResourceRowErrors {
  name?: string;
  quantity?: string;
}

export interface BillRowErrors {
  submitted_bill?: string;
  approved_bill?: string;
  submitted_date?: string;
  approved_date?: string;
}

export function isResourceRowEmpty(row: WorkResourceRow): boolean {
  return (
    row.name.trim() === "" &&
    row.type.trim() === "" &&
    row.unit.trim() === "" &&
    row.quantity.trim() === ""
  );
}

export function isBillRowEmpty(row: BillRow): boolean {
  return (
    row.submitted_bill.trim() === "" &&
    row.approved_bill.trim() === "" &&
    row.submitted_date.trim() === "" &&
    row.approved_date.trim() === ""
  );
}

export function validateWorkResources(
  rows: WorkResourceRow[]
): Record<number, WorkResourceRowErrors> {
  const errors: Record<number, WorkResourceRowErrors> = {};

  rows.forEach((row, index) => {
    if (isResourceRowEmpty(row)) return;
    const rowErrors: WorkResourceRowErrors = {};
    if (!row.name.trim()) rowErrors.name = "Select a resource";
    const quantityError = validatePositiveNumber(row.quantity, "Quantity");
    if (quantityError) rowErrors.quantity = quantityError;
    if (Object.keys(rowErrors).length > 0) errors[index] = rowErrors;
  });

  return errors;
}

export function validateWorkFinances(rows: BillRow[]): Record<number, BillRowErrors> {
  const errors: Record<number, BillRowErrors> = {};

  rows.forEach((row, index) => {
    if (isBillRowEmpty(row)) return;
    const rowErrors: BillRowErrors = {};

    const submittedError = validateNonNegativeNumber(row.submitted_bill, "Submitted bill");
    if (submittedError) rowErrors.submitted_bill = submittedError;

    if (row.approved_bill.trim() !== "") {
      const approvedError = validateNonNegativeNumber(row.approved_bill, "Approved bill");
      if (approvedError) {
        rowErrors.approved_bill = approvedError;
      } else if (!submittedError) {
        const submitted = Number(row.submitted_bill);
        const approved = Number(row.approved_bill);
        if (approved > submitted) {
          rowErrors.approved_bill = "Approved bill cannot exceed submitted bill";
        }
      }
    }

    if (
      row.submitted_date &&
      row.approved_date &&
      row.approved_date < row.submitted_date
    ) {
      rowErrors.approved_date = "Approved date cannot be before submitted date";
    }

    if (Object.keys(rowErrors).length > 0) errors[index] = rowErrors;
  });

  return errors;
}

export function hasRowErrors<T extends object>(errors: Record<number, T>): boolean {
  return Object.values(errors).some((row) =>
    Object.values(row).some((message) => Boolean(message))
  );
}
