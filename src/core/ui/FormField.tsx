import type { ReactNode } from "react";
import { Field } from "@chakra-ui/react";

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  children: ReactNode;
}

export function FormField({ label, required, error, helperText, children }: FormFieldProps) {
  return (
    <Field.Root invalid={Boolean(error)}>
      <Field.Label>
        {label}
        {required ? <span style={{ color: "red", marginLeft: "2px" }}>*</span> : null}
      </Field.Label>
      {children}
      {error ? <Field.ErrorText>{error}</Field.ErrorText> : null}
      {!error && helperText ? (
        <Field.HelperText fontSize="xs" color="gray.500">
          {helperText}
        </Field.HelperText>
      ) : null}
    </Field.Root>
  );
}
