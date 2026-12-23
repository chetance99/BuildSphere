import { Input, SimpleGrid, Stack } from "@chakra-ui/react";
import { FormField } from "../../../core/ui/FormField";
import { formatIndianNumber } from "../../../core/utils/format";

export interface WorkFormValues {
  workName: string;
  tenderId: number | null;
  cost: number | null;
  costDisplay: string;
  appliedDifference: number | null;
  workDate: string;
  validity: number | null;
}

export type WorkFormErrorKey = "workName" | "tenderId" | "cost" | "appliedDifference";
export type WorkFormErrors = Partial<Record<WorkFormErrorKey, string>>;

interface WorkFormProps {
  values: WorkFormValues;
  errors: WorkFormErrors;
  onChange: (patch: Partial<WorkFormValues>) => void;
}

export function WorkForm({ values, errors, onChange }: WorkFormProps) {
  const finalAmount =
    values.cost !== null && values.appliedDifference !== null
      ? values.cost + (values.cost * values.appliedDifference) / 100
      : null;

  return (
    <Stack gap={5}>
      <FormField label="Work Name" required error={errors.workName}>
        <Input
          value={values.workName}
          onChange={(event) => onChange({ workName: event.target.value })}
          placeholder="e.g. NH-44 Culvert Works"
        />
      </FormField>

      <FormField label="Tender ID" required error={errors.tenderId}>
        <Input
          type="number"
          value={values.tenderId ?? ""}
          onChange={(event) =>
            onChange({ tenderId: event.target.value ? Number(event.target.value) : null })
          }
        />
      </FormField>

      <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={4}>
        <FormField label="Cost" required error={errors.cost}>
          <Input
            type="text"
            inputMode="numeric"
            value={values.costDisplay}
            onChange={(event) => {
              const raw = event.target.value.replace(/[^0-9]/g, "");
              const cost = raw ? Number(raw) : null;
              onChange({
                cost,
                costDisplay: raw ? formatIndianNumber(raw, "") : "",
              });
            }}
            placeholder="e.g. 1,50,000"
          />
        </FormField>

        <FormField
          label="Applied Difference (%)"
          required
          error={errors.appliedDifference}
        >
          <Input
            type="number"
            value={values.appliedDifference ?? ""}
            onChange={(event) =>
              onChange({
                appliedDifference: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
        </FormField>

        <FormField label="Final Amount">
          <Input
            value={finalAmount !== null ? formatIndianNumber(finalAmount, "") : ""}
            readOnly
            bg="gray.50"
          />
        </FormField>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        <FormField label="Date of Work Order">
          <Input
            type="date"
            value={values.workDate}
            onChange={(event) => onChange({ workDate: event.target.value })}
          />
        </FormField>

        <FormField label="Validity (Months)">
          <Input
            type="number"
            min={0}
            value={values.validity ?? ""}
            onChange={(event) =>
              onChange({ validity: event.target.value ? Number(event.target.value) : null })
            }
          />
        </FormField>
      </SimpleGrid>
    </Stack>
  );
}
