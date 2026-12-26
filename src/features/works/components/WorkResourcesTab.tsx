import { Plus, Trash2 } from "lucide-react";
import { DateInput } from "../../../core/ui/DateInput";
import { Button } from "../../../core/ui/primitives/button";
import { Input } from "../../../core/ui/primitives/input";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { toISODate } from "../../../core/utils/format";
import type { WorkResourceMaster, WorkResourceRow } from "../types";
import type { WorkResourceRowErrors } from "../validation";
import { RowField } from "./RowField";

interface WorkResourcesTabProps {
  rows: WorkResourceRow[];
  resourcesMaster: WorkResourceMaster[];
  onChange: (rows: WorkResourceRow[]) => void;
  errors?: Record<number, WorkResourceRowErrors>;
}

function splitOptions(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function WorkResourcesTab({
  rows,
  resourcesMaster,
  onChange,
  errors = {},
}: WorkResourcesTabProps) {
  const addRow = () => {
    onChange([
      ...rows,
      {
        name: "",
        type: "",
        unit: "",
        quantity: "",
        resource_added_date: toISODate(new Date()),
      },
    ]);
  };

  const updateRow = (index: number, patch: Partial<WorkResourceRow>) => {
    onChange(
      rows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const next = { ...row, ...patch };
        if (patch.name !== undefined) {
          next.type = "";
          next.unit = "";
        }
        return next;
      })
    );
  };

  const removeRow = (index: number) => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  const columns = "lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.3fr_2.25rem]";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={addRow}>
          <Plus aria-hidden="true" />
          Add Resource
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
          No resources added yet
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className={`hidden gap-2 text-xs text-muted-foreground lg:grid ${columns}`}>
            <span>Resource</span>
            <span>Type</span>
            <span>Quantity</span>
            <span>Unit</span>
            <span>Resource Added Date</span>
          </div>
          {rows.map((row, index) => {
            const resource = resourcesMaster.find((item) => item.name === row.name);
            const types = splitOptions(resource?.types);
            const units = splitOptions(resource?.units);
            const rowErrors = errors[index] ?? {};
            return (
              <div
                key={index}
                className={`grid grid-cols-2 items-start gap-3 rounded-lg border p-3 lg:gap-2 lg:border-0 lg:p-0 ${columns}`}
              >
                <RowField label="Resource" error={rowErrors.name} className="col-span-2 lg:col-span-1">
                  <NativeSelect
                    aria-label="Resource"
                    value={row.name}
                    aria-invalid={Boolean(rowErrors.name) || undefined}
                    onChange={(event) => updateRow(index, { name: event.target.value })}
                  >
                    <NativeSelectOption value="" disabled hidden>
                      Select
                    </NativeSelectOption>
                    {resourcesMaster.map((item) => (
                      <NativeSelectOption key={item.id} value={item.name}>
                        {item.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RowField>
                <RowField label="Type">
                  <NativeSelect
                    aria-label="Type"
                    disabled={!resource}
                    value={row.type}
                    onChange={(event) => updateRow(index, { type: event.target.value })}
                  >
                    <NativeSelectOption value="" disabled hidden>
                      Select
                    </NativeSelectOption>
                    {types.map((type) => (
                      <NativeSelectOption key={type} value={type}>
                        {type}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RowField>
                <RowField label="Quantity" error={rowErrors.quantity}>
                  <Input
                    aria-label="Quantity"
                    type="number"
                    min={0}
                    step="any"
                    value={row.quantity}
                    aria-invalid={Boolean(rowErrors.quantity) || undefined}
                    onChange={(event) => updateRow(index, { quantity: event.target.value })}
                  />
                </RowField>
                <RowField label="Unit">
                  <NativeSelect
                    aria-label="Unit"
                    disabled={!resource}
                    value={row.unit}
                    onChange={(event) => updateRow(index, { unit: event.target.value })}
                  >
                    <NativeSelectOption value="" disabled hidden>
                      Select
                    </NativeSelectOption>
                    {units.map((unit) => (
                      <NativeSelectOption key={unit} value={unit}>
                        {unit}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RowField>
                <RowField label="Resource Added Date">
                  <DateInput
                    aria-label="Resource Added Date"
                    value={row.resource_added_date}
                    onChange={(value) => updateRow(index, { resource_added_date: value })}
                  />
                </RowField>
                <div className="col-span-2 flex justify-end lg:col-span-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    aria-label="Remove resource row"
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
