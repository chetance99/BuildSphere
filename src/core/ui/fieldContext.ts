import { createContext, useContext } from "react";

export interface FieldControl {
  id: string;
  invalid: boolean;
  describedBy?: string;
}

export const FieldContext = createContext<FieldControl | null>(null);

/** Connects a form control to the surrounding FormField's label and message. */
export function useFieldControl(props: {
  id?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-describedby"?: string;
}) {
  const field = useContext(FieldContext);
  return {
    id: props.id ?? field?.id,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid || undefined),
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
  };
}
