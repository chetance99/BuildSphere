import { Plus, Trash2 } from "lucide-react";
import { DateInput } from "../../../core/ui/DateInput";
import { Button } from "../../../core/ui/primitives/button";
import { Input } from "../../../core/ui/primitives/input";
import { formatCurrency, formatIndianNumber, toISODate } from "../../../core/utils/format";
import type { BillRow } from "../types";
import type { BillRowErrors } from "../validation";
import { RowField } from "./RowField";

interface WorkFinancialsTabProps {
  rows: BillRow[];
  onChange: (rows: BillRow[]) => void;
  errors?: Record<number, BillRowErrors>;
}

export function WorkFinancialsTab({ rows, onChange, errors = {} }: WorkFinancialsTabProps) {
  const totals = rows.reduce(
    (acc, row) => {
      acc.submitted += Number(row.submitted_bill || 0);
      acc.approved += Number(row.approved_bill || 0);
      acc.pending += Number(row.pending_amount || 0);
      return acc;
    },
    { submitted: 0, approved: 0, pending: 0 }
  );

  const addRow = () => {
    onChange([
      ...rows,
      {
        submitted_bill: "",
        submitted_date: toISODate(new Date()),
        approved_bill: "",
        approved_date: "",
        pending_amount: "",
      },
    ]);
  };

  const updateRow = (index: number, key: keyof BillRow, value: string) => {
    onChange(
      rows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const next = { ...row, [key]: value };
        const submitted = Number(next.submitted_bill || 0);
        const approved = Number(next.approved_bill || 0);
        next.pending_amount = (submitted - approved).toString();
        return next;
      })
    );
  };

  const removeRow = (index: number) => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  const columns = "lg:grid-cols-[1fr_1.3fr_1fr_1.3fr_1fr_2.25rem]";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <dl className="grid w-full grid-cols-3 gap-4 rounded-lg border bg-muted/50 px-4 py-3 sm:w-auto sm:gap-8">
          {(
            [
              ["Submitted", totals.submitted],
              ["Approved", totals.approved],
              ["Pending", totals.pending],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-semibold tabular-nums">{formatCurrency(value)}</dd>
            </div>
          ))}
        </dl>
        <Button type="button" size="sm" className="self-end" onClick={addRow}>
          <Plus aria-hidden="true" />
          Add Bill
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
          No bills added yet
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className={`hidden gap-2 text-xs text-muted-foreground lg:grid ${columns}`}>
            <span>Submitted Bill</span>
            <span>Submitted Date</span>
            <span>Approved Bill</span>
            <span>Approved Date</span>
            <span>Pending Bill</span>
          </div>
          {rows.map((row, index) => {
            const rowErrors = errors[index] ?? {};
            return (
              <div
                key={index}
                className={`grid grid-cols-2 items-start gap-3 rounded-lg border p-3 lg:gap-2 lg:border-0 lg:p-0 ${columns}`}
              >
                <RowField label="Submitted Bill" error={rowErrors.submitted_bill}>
                  <Input
                    aria-label="Submitted Bill"
                    type="number"
                    min={0}
                    step="any"
                    value={row.submitted_bill}
                    aria-invalid={Boolean(rowErrors.submitted_bill) || undefined}
                    onChange={(event) => updateRow(index, "submitted_bill", event.target.value)}
                  />
                </RowField>
                <RowField label="Submitted Date" error={rowErrors.submitted_date}>
                  <DateInput
                    aria-label="Submitted Date"
                    value={row.submitted_date}
                    onChange={(value) => updateRow(index, "submitted_date", value)}
                  />
                </RowField>
                <RowField label="Approved Bill" error={rowErrors.approved_bill}>
                  <Input
                    aria-label="Approved Bill"
                    type="number"
                    min={0}
                    step="any"
                    value={row.approved_bill}
                    aria-invalid={Boolean(rowErrors.approved_bill) || undefined}
                    onChange={(event) => updateRow(index, "approved_bill", event.target.value)}
                  />
                </RowField>
                <RowField label="Approved Date" error={rowErrors.approved_date}>
                  <DateInput
                    aria-label="Approved Date"
                    value={row.approved_date}
                    onChange={(value) => updateRow(index, "approved_date", value)}
                  />
                </RowField>
                <RowField label="Pending Bill">
                  <Input
                    aria-label="Pending Bill"
                    value={formatIndianNumber(row.pending_amount, "")}
                    readOnly
                    className="bg-muted"
                  />
                </RowField>
                <div className="flex items-end justify-end self-end lg:self-start">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    aria-label="Remove bill row"
                    onClick={() => removeRow(index)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
